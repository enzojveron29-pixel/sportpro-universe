import { setCloudLocalItem } from '../cloudLocalWrite';
import { recordQuickAttendanceLocal } from '../attendanceQuickSync';
import type { BookingsStoreState, BookingSlot } from '../bookingsUtils';
import type { CalendarEvent } from '../calendarUtils';
import {
  deriveLegacyCoachFields,
  parseTechnicalStaffText,
} from '../categoriesUtils';
import type { CategoryDivisionRecord, CategoryGroup, CategoryStaffAssignment, DisciplineRecord } from '../categoriesUtils';
import type { ClearancesStoreState, ClearanceRecord } from '../clearancesUtils';
import type { ContractRecord } from '../contractsUtils';
import { ENROLLMENT_UPDATED_EVENT, EnrollmentRecord } from '../enrollmentUtils';
import type { InstitutionalEvent } from '../eventsUtils';
import type { FamiliesPortalStoreState } from '../familiesUtils';
import type { FinanceLedgerEntry } from '../finanzasUtils';
import type { HRStoreState, StaffMemberRecord } from '../hrUtils';
import type { InstalacionesStoreState, InventoryItemRecord } from '../instalacionesUtils';
import type { MatchSheet } from '../partidosUtils';
import {
  CentralPersonProfileKind,
  CentralPersonRecord,
  CentralPersonStatus,
  FamilyLinkRecord,
  FeeBadgeStatus,
  MedicalBadgeStatus,
  PersonPrivateDocument,
  pushSubmoduleRecordToFirestore,
} from '../personasFirestore';
import type { ExerciseCatalogItem } from '../planningUtils';
import type { ProspectRecord, ScoutingStoreState } from '../scoutingUtils';
import type { InstitutionBranch, SportProRole } from '../../types/sportpro';
import { getAuthBearerToken } from '../firebase';
import { SYSTEM_MODULES } from '../../data/catalog';
import { recordImportHistory } from './equivalenceStore';
import { BULK_IMPORT_SCHEMAS } from './moduleSchemas';
import { normalizeDniDigits, normalizeLookupToken, sanitizeSafeDocId } from './securitySanitizer';
import type {
  BulkImportCatalogSnapshot,
  BulkImportExecutionResult,
  BulkImportModuleId,
  ClassifiedBulkRow,
  RowExecutionOutcome,
} from './types';

export interface BulkImportExecutionCallbacks {
  institutionId: string;
  institutionName: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  operationalSubmoduleId?: string;
  upsertCentralPerson: (params: any) => Promise<{ status: string; person: CentralPersonRecord }>;
  addPrivateDocument: (personId: string, docItem: Omit<PersonPrivateDocument, 'id' | 'uploadedAtISO'>) => Promise<void>;
  upsertFamilyLink: (link: Omit<FamilyLinkRecord, 'createdAtISO' | 'updatedAtISO' | 'institutionId' | 'ownerUid'>) => Promise<FamilyLinkRecord>;
  upsertDiscipline: (d: DisciplineRecord) => DisciplineRecord;
  upsertCategory: (c: CategoryDivisionRecord, actorName?: string, action?: 'creada' | 'editada') => CategoryDivisionRecord;
  updateCategoryGroups: (categoryId: string, groups: CategoryGroup[], actorName?: string) => void;
  addBranchToInstitution: (institutionId: string, branch: InstitutionBranch) => Promise<void>;
  createModuleItem: (input: {
    moduleId: string;
    areaId: string;
    title: string;
    subtitle?: string;
    category?: string;
    status: string;
    metricValue?: string;
    dateStr?: string;
  }) => Promise<string>;
  logAudit: (action: string, moduleId: string, detail: string) => void;
  addNotification: (n: { title: string; body: string; moduleId: string; priority: 'normal' | 'alta' }) => void;
}

const CHUNK_SIZE = 25;

function yieldFrame(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 12));
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, val: unknown): void {
  try {
    setCloudLocalItem(key, JSON.stringify(val));
  } catch {
    // ignore storage quota errors
  }
}

export async function executeBulkImportBatch(params: {
  moduleId: BulkImportModuleId;
  fileName: string;
  rows: ClassifiedBulkRow[];
  catalogs: BulkImportCatalogSnapshot;
  callbacks: BulkImportExecutionCallbacks;
  onProgress?: (processed: number, total: number, lastLabel: string) => void;
}): Promise<BulkImportExecutionResult> {
  const { moduleId, fileName, rows, catalogs, callbacks, onProgress } = params;
  const startedAtISO = new Date().toISOString();
  const jobId = `imp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const schema = BULK_IMPORT_SCHEMAS[moduleId];
  const instId = callbacks.institutionId;

  const outcomes: RowExecutionOutcome[] = [];
  let createdCount = 0;
  let updatedCount = 0;
  let relationsAddedCount = 0;
  let skippedCount = 0;
  let rejectedCount = 0;

  // Keep in-batch created people & categories lookup so subsequent rows in the same batch link seamlessly
  const batchPeopleByDni = new Map<string, CentralPersonRecord>();
  catalogs.persons.forEach((p) => {
    const dni = normalizeDniDigits(catalogs.dossiers[p.id]?.dni || '');
    if (dni) batchPeopleByDni.set(dni, p);
  });
  const batchPeopleByName = new Map<string, CentralPersonRecord>();
  catalogs.persons.forEach((p) => {
    batchPeopleByName.set(normalizeLookupToken(p.fullName), p);
  });

  const serverBranchesQueue: InstitutionBranch[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const displayLabel =
      row.normalizedData.fullName ||
      row.normalizedData.personName ||
      row.normalizedData.guardianName ||
      row.normalizedData.name ||
      row.normalizedData.title ||
      row.normalizedData.concept ||
      `Fila ${row.rowIndex}`;

    if (!row.selected || (row.duplicate && row.duplicate.selectedAction === 'skip')) {
      skippedCount += 1;
      outcomes.push({
        rowUid: row.rowUid,
        sheetName: row.sheetName,
        rowIndex: row.rowIndex,
        displayLabel,
        outcome: 'skipped',
        relationsCreated: [],
        message: row.duplicate
          ? `Omitido por duplicado (${row.duplicate.reason}).`
          : 'Fila desmarcada antes de ejecutar.',
      });
      onProgress?.(i + 1, rows.length, displayLabel);
      continue;
    }

    if (row.status === 'error') {
      rejectedCount += 1;
      outcomes.push({
        rowUid: row.rowUid,
        sheetName: row.sheetName,
        rowIndex: row.rowIndex,
        displayLabel,
        outcome: 'rejected',
        relationsCreated: [],
        message: row.issues.map((iss) => iss.message).join(' '),
      });
      onProgress?.(i + 1, rows.length, displayLabel);
      continue;
    }

    try {
      const res = await processSingleRow({
        moduleId,
        row,
        instId,
        catalogs,
        callbacks,
        batchPeopleByDni,
        batchPeopleByName,
        serverBranchesQueue,
      });
      if (res.outcome === 'created') createdCount += 1;
      else if (res.outcome === 'updated') updatedCount += 1;
      else if (res.outcome === 'relation_added') relationsAddedCount += 1;
      else if (res.outcome === 'skipped') skippedCount += 1;
      else rejectedCount += 1;

      if (res.relationsCreated.length > 0 && res.outcome !== 'relation_added') {
        relationsAddedCount += res.relationsCreated.length;
      }

      outcomes.push(res);
    } catch (err) {
      rejectedCount += 1;
      outcomes.push({
        rowUid: row.rowUid,
        sheetName: row.sheetName,
        rowIndex: row.rowIndex,
        displayLabel,
        outcome: 'rejected',
        relationsCreated: [],
        message: err instanceof Error ? err.message : 'Error inesperado al registrar la fila.',
      });
    }

    onProgress?.(i + 1, rows.length, displayLabel);
    if ((i + 1) % CHUNK_SIZE === 0) {
      await yieldFrame();
    }
  }

  // Optional server-side batch commit for branches when bearer token exists
  if (serverBranchesQueue.length > 0) {
    try {
      const token = await getAuthBearerToken();
      if (token) {
        await fetch('/api/bulk-import/commit-server-entities', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            institutionId: instId,
            entityType: 'branches',
            items: serverBranchesQueue,
          }),
        });
      }
    } catch {
      // local/Firestore branch already persisted
    }
  }

  const finishedAtISO = new Date().toISOString();
  const finalStatus: BulkImportExecutionResult['status'] =
    createdCount + updatedCount + relationsAddedCount === 0 && rejectedCount > 0
      ? 'failed'
      : rejectedCount > 0
      ? 'completed_with_errors'
      : 'completed';

  const result: BulkImportExecutionResult = {
    jobId,
    moduleId,
    moduleTitle: schema.title,
    institutionId: instId,
    fileName,
    startedAtISO,
    finishedAtISO,
    totalRows: rows.length,
    createdCount,
    updatedCount,
    relationsAddedCount,
    skippedCount,
    rejectedCount,
    status: finalStatus,
    outcomes,
  };

  callbacks.logAudit(
    'Importación Masiva Inteligente',
    moduleId,
    `Lote ${fileName}: ${createdCount} creados, ${updatedCount} actualizados, ${relationsAddedCount} vínculos, ${skippedCount} omitidos, ${rejectedCount} rechazados.`
  );
  callbacks.addNotification({
    title: `Importación completada — ${schema.shortLabel}`,
    body: `${createdCount + updatedCount} registros procesados desde ${fileName}.`,
    moduleId: callbacks.operationalSubmoduleId || 'personas',
    priority: rejectedCount > 0 ? 'alta' : 'normal',
  });

  await recordImportHistory({
    id: jobId,
    institutionId: instId,
    actorUid: callbacks.actorUid,
    actorName: callbacks.actorName,
    moduleId,
    fileName,
    totalRows: rows.length,
    createdCount,
    updatedCount,
    skippedCount,
    rejectedCount,
    relationsCreated: relationsAddedCount,
    status: finalStatus,
    createdAt: finishedAtISO,
  });

  return result;
}

async function processSingleRow(params: {
  moduleId: BulkImportModuleId;
  row: ClassifiedBulkRow;
  instId: string;
  catalogs: BulkImportCatalogSnapshot;
  callbacks: BulkImportExecutionCallbacks;
  batchPeopleByDni: Map<string, CentralPersonRecord>;
  batchPeopleByName: Map<string, CentralPersonRecord>;
  serverBranchesQueue: InstitutionBranch[];
}): Promise<RowExecutionOutcome> {
  const {
    moduleId,
    row,
    instId,
    catalogs,
    callbacks,
    batchPeopleByDni,
    batchPeopleByName,
    serverBranchesQueue,
  } = params;
  const d = row.normalizedData;
  const rc = row.resolvedCatalogs;
  const nowISO = new Date().toISOString();
  const allowUpdate = row.duplicate?.selectedAction === 'update';
  const addRelOnly = row.duplicate?.selectedAction === 'add_relation';

  const findPerson = (name?: string, dni?: string): CentralPersonRecord | undefined => {
    const cleanDni = normalizeDniDigits(dni || '');
    if (cleanDni && batchPeopleByDni.has(cleanDni)) {
      return batchPeopleByDni.get(cleanDni);
    }
    const resolvedId = rc.personName?.resolvedId || rc.dependentName?.resolvedId;
    if (resolvedId) {
      const found = catalogs.persons.find((p) => p.id === resolvedId);
      if (found) return found;
    }
    if (name) {
      return batchPeopleByName.get(normalizeLookupToken(name));
    }
    return undefined;
  };

  if (moduleId === 'padron_central' || moduleId === 'deportistas') {
    const discId = rc.primaryDiscipline?.resolvedId;
    const discName = rc.primaryDiscipline?.resolvedLabel || d.primaryDiscipline || 'General';
    const catId = rc.categoryName?.resolvedId;
    const catName = rc.categoryName?.resolvedLabel || d.categoryName || 'General';
    const grpName = rc.groupName?.resolvedLabel || d.groupName || '';
    const sedeName = rc.sedeName?.resolvedLabel || d.sedeName || callbacks.institutionName;
    const roleLabel = rc.roleTag?.resolvedLabel || d.roleTag || 'Atleta/Deportista';
    const roleMatch = catalogs.roleOptions.find(
      (r) => r.code === rc.roleTag?.resolvedId || r.label === roleLabel
    );

    const existing = row.duplicate?.matchedEntityId
      ? catalogs.persons.find((p) => p.id === row.duplicate?.matchedEntityId)
      : findPerson(d.fullName, d.dni);

    const upsertRes = await callbacks.upsertCentralPerson({
      personId: existing?.id,
      fullName: d.fullName,
      profileKind: (d.profileKind as CentralPersonProfileKind) || (moduleId === 'deportistas' ? 'Deportista' : 'Deportista'),
      roleTag: roleMatch?.baseRole || roleLabel,
      ax02RoleCode: roleMatch?.code,
      ax02RoleTitle: roleMatch?.label,
      sedeName,
      primaryDiscipline: discName,
      disciplineIds: discId ? [discId] : [],
      categoryId: catId,
      categoryName: catName,
      groupNames: grpName ? [grpName] : [],
      squadRole: d.squadRole || 'Titular',
      jerseyNumber: d.jerseyNumber || '—',
      positionOrSpecialty: d.positionOrSpecialty || 'Deportista Activo',
      status: (d.status as CentralPersonStatus) || 'Habilitado',
      expiresAtISO: d.expiresAtISO,
      medicalBadge: (d.medicalBadge as MedicalBadgeStatus) || 'Vigente',
      feeStatus: (d.feeStatus as FeeBadgeStatus) || 'Al día',
      dni: d.dni,
      birthDateISO: d.birthDateISO || '2006-01-01',
      phone: d.phone || '',
      email: d.email || '',
      address: d.address || '',
      bloodType: d.bloodType || 'O+',
      medicalInsurance: d.medicalInsurance || '',
      allergies: d.allergies || 'Ninguna conocida',
      guardianName: d.guardianName,
      guardianDni: d.guardianDni,
      guardianPhone: d.guardianPhone,
      guardianEmail: d.guardianEmail,
      guardianRelation: d.guardianRelation,
      allowUpdateExisting: allowUpdate || addRelOnly || Boolean(existing),
    });

    const p = upsertRes.person;
    if (d.dni) batchPeopleByDni.set(normalizeDniDigits(d.dni), p);
    batchPeopleByName.set(normalizeLookupToken(p.fullName), p);

    const relationsCreated: string[] = [];
    if (discId) relationsCreated.push(`Disciplina ${discName}`);
    if (catId) relationsCreated.push(`Categoría ${catName}`);
    if (grpName) relationsCreated.push(`Grupo ${grpName}`);

    // If guardian fields included, auto-link family group!
    if (d.guardianName) {
      const gDni = normalizeDniDigits(d.guardianDni || '');
      const famId = sanitizeSafeDocId(`fam_${gDni || normalizeLookupToken(d.guardianName)}`);
      await callbacks.upsertFamilyLink({
        id: famId,
        guardianUid: `tut_${gDni || normalizeLookupToken(d.guardianName).slice(0, 24)}`,
        familyTitle: `Familia ${d.guardianName.split(' ').slice(-1)[0] || d.guardianName}`,
        guardianName: d.guardianName,
        guardianDni: gDni,
        guardianPhone: d.guardianPhone || d.phone || '',
        guardianEmail: d.guardianEmail || d.email || '',
        relation: d.guardianRelation || 'Tutor',
        dependentPersonIds: [p.id],
        dependentsSummary: [
          {
            personId: p.id,
            name: p.fullName,
            birthDateISO: d.birthDateISO || '2010-01-01',
            category: p.categoryName,
            discipline: p.primaryDiscipline,
            medicalBadge: p.medicalBadge,
            feeStatus: p.feeStatus,
            attendancePct: p.attendancePct,
            minorProtected: p.isMinor,
          },
        ],
        pickupContacts: [],
        status: 'Activo',
      });
      relationsCreated.push(`Tutor vinculado: ${d.guardianName}`);
    }

    return {
      rowUid: row.rowUid,
      sheetName: row.sheetName,
      rowIndex: row.rowIndex,
      displayLabel: p.fullName,
      outcome: upsertRes.status === 'updated' ? 'updated' : 'created',
      relationsCreated,
      message: `${upsertRes.status === 'updated' ? 'Actualizado' : 'Registrado'} en Padrón Central (${p.legajoCode}).`,
      createdEntityId: p.id,
    };
  }

  if (moduleId === 'familias') {
    const depPerson = findPerson(d.dependentName, d.dependentDni);
    const gDni = normalizeDniDigits(d.guardianDni || '');
    const existingFam = catalogs.familyLinks.find(
      (f) =>
        (gDni && normalizeDniDigits(f.guardianDni) === gDni) ||
        normalizeLookupToken(f.guardianName) === normalizeLookupToken(d.guardianName || '')
    );
    const famId = existingFam?.id || sanitizeSafeDocId(`fam_${gDni || Date.now()}`);
    const depIds = Array.from(
      new Set([...(existingFam?.dependentPersonIds || []), ...(depPerson ? [depPerson.id] : [])])
    );
    const depSummaries = [...(existingFam?.dependentsSummary || [])];
    if (depPerson && !depSummaries.some((s) => s.personId === depPerson.id)) {
      depSummaries.push({
        personId: depPerson.id,
        name: depPerson.fullName,
        birthDateISO: d.dependentBirthDate || '2010-01-01',
        category: depPerson.categoryName,
        discipline: depPerson.primaryDiscipline,
        medicalBadge: depPerson.medicalBadge,
        feeStatus: depPerson.feeStatus,
        attendancePct: depPerson.attendancePct,
        minorProtected: depPerson.isMinor,
      });
    }
    const pickups = [...(existingFam?.pickupContacts || [])];
    if (d.pickupName) {
      pickups.push({
        id: `pk_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        name: d.pickupName,
        dni: normalizeDniDigits(d.pickupDni || ''),
        relation: 'Familiar autorizado',
        phone: d.pickupPhone || '',
        active: true,
      });
    }

    const saved = await callbacks.upsertFamilyLink({
      id: famId,
      guardianUid: existingFam?.guardianUid || `tut_${gDni || famId}`,
      familyTitle: d.familyTitle || `Familia ${d.guardianName}`,
      guardianName: d.guardianName,
      guardianDni: gDni,
      guardianPhone: d.guardianPhone || existingFam?.guardianPhone || '',
      guardianEmail: d.guardianEmail || existingFam?.guardianEmail || '',
      relation: d.relation || existingFam?.relation || 'Tutor',
      dependentPersonIds: depIds,
      dependentsSummary: depSummaries,
      pickupContacts: pickups,
      status: 'Activo',
    });

    // Also mirror into FamiliesPortal local store for immediate UI reflection
    const famKey = `sportpro_families_v2_${instId}`;
    const famStore = safeReadJson<FamiliesPortalStoreState>(famKey, {
      families: [],
      authorizations: [],
      justifications: [],
      invoices: [],
      circulars: [],
      messages: [],
    });
    const idx = famStore.families.findIndex((f) => f.id === saved.id);
    const nextGroup = {
      id: saved.id,
      familyTitle: saved.familyTitle,
      tutorName: saved.guardianName,
      tutorDni: saved.guardianDni,
      tutorPhone: saved.guardianPhone,
      tutorEmail: saved.guardianEmail,
      dependents: depPerson
        ? [
            {
              id: depPerson.id,
              fullName: depPerson.fullName,
              dni: normalizeDniDigits(d.dependentDni || ''),
              age: 14,
              category: depPerson.categoryName,
              discipline: depPerson.primaryDiscipline,
              coachName: depPerson.assignedProfessorName || 'Staff Técnico',
              attendancePct: depPerson.attendancePct,
              medicalStatus: 'Vigente' as const,
              medicalExpiryISO: '2026-12-31',
              nextActivity: 'Entrenamiento semanal',
              monthlyFeeARS: 32000,
              siblingDiscountPct: depIds.length > 1 ? 15 : 0,
            },
          ]
        : [],
      pickupContacts: pickups.map((p) => ({
        id: p.id,
        fullName: p.name,
        dni: p.dni,
        relation: p.relation,
        phone: p.phone,
        active: p.active,
        createdAtISO: nowISO,
      })),
    };
    if (idx >= 0) famStore.families[idx] = { ...famStore.families[idx], ...nextGroup };
    else famStore.families.unshift(nextGroup);
    safeWriteJson(famKey, famStore);

    return {
      rowUid: row.rowUid,
      sheetName: row.sheetName,
      rowIndex: row.rowIndex,
      displayLabel: saved.familyTitle,
      outcome: existingFam ? 'relation_added' : 'created',
      relationsCreated: depPerson ? [`Integrante vinculado: ${depPerson.fullName}`] : [],
      message: existingFam
        ? `Grupo familiar actualizado con integrante/autorizado.`
        : `Grupo familiar "${saved.familyTitle}" registrado.`,
      createdEntityId: saved.id,
    };
  }

  if (moduleId === 'documentacion_pasaporte') {
    const targetPerson = findPerson(d.personName, d.personDni);
    if (!targetPerson) {
      return {
        rowUid: row.rowUid,
        sheetName: row.sheetName,
        rowIndex: row.rowIndex,
        displayLabel: d.personName || d.title,
        outcome: 'rejected',
        relationsCreated: [],
        message: 'No se encontró la persona titular en el Padrón Central.',
      };
    }
    const validDocTypes: PersonPrivateDocument['docType'][] = [
      'DNI',
      'Apto Médico',
      'Autorización',
      'Contrato',
      'Pase',
      'Seguro',
      'Otro',
    ];
    const docType = validDocTypes.includes(d.docType as PersonPrivateDocument['docType'])
      ? (d.docType as PersonPrivateDocument['docType'])
      : 'Otro';
    await callbacks.addPrivateDocument(targetPerson.id, {
      docType,
      title: `${d.title}${d.docNumber ? ` (${d.docNumber})` : ''}`,
      fileRef: d.fileRef || `doc://import/${sanitizeSafeDocId(d.docNumber || d.title)}`,
      mimeType: 'application/pdf',
      uploadedBy: callbacks.actorName,
      verified: d.verified === 'Verificado',
      isPrivate: true,
      minorProtected: targetPerson.isMinor,
      expiresAtISO: d.expiresAtISO || undefined,
    });
    return {
      rowUid: row.rowUid,
      sheetName: row.sheetName,
      rowIndex: row.rowIndex,
      displayLabel: `${targetPerson.fullName} — ${d.title}`,
      outcome: 'created',
      relationsCreated: [`Pasaporte: ${targetPerson.fullName}`],
      message: `Documento "${docType}" anexado al legajo y pasaporte digital.`,
      createdEntityId: targetPerson.id,
    };
  }

  if (moduleId === 'disciplinas') {
    const discId = row.duplicate?.matchedEntityId || sanitizeSafeDocId(`disc_${normalizeLookupToken(d.name)}`);
    const record: DisciplineRecord = {
      id: discId,
      institutionId: instId,
      name: d.name,
      code: (d.code || d.name.slice(0, 3)).toUpperCase(),
      coordinator: d.coordinator || callbacks.actorName,
      modality: (d.modality as DisciplineRecord['modality']) || 'Competitivo',
      mainVenue: d.mainVenue || 'Sede Central',
      defaultMonthlyFeeARS: Number(d.defaultMonthlyFeeARS) || 0,
      active: true,
      description: d.description || 'Disciplina importada masivamente',
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    };
    callbacks.upsertDiscipline(record);
    return {
      rowUid: row.rowUid,
      sheetName: row.sheetName,
      rowIndex: row.rowIndex,
      displayLabel: record.name,
      outcome: row.duplicate?.matchedEntityId ? 'updated' : 'created',
      relationsCreated: [],
      message: `Disciplina "${record.name}" guardada en el catálogo.`,
      createdEntityId: record.id,
    };
  }

  if (moduleId === 'categorias') {
    const discId =
      rc.disciplineName?.resolvedId ||
      catalogs.disciplines.find(
        (x) => normalizeLookupToken(x.name) === normalizeLookupToken(d.disciplineName || '')
      )?.id ||
      catalogs.disciplines[0]?.id ||
      'disc_general';
    const catId = row.duplicate?.matchedEntityId || sanitizeSafeDocId(`cat_${discId}_${normalizeLookupToken(d.name)}`);
    const parsedTeam: CategoryStaffAssignment[] = d.technicalStaff
      ? parseTechnicalStaffText(d.technicalStaff)
      : [];
    if (d.headCoach && !parsedTeam.some((m) => m.fullName.toLowerCase() === d.headCoach.trim().toLowerCase())) {
      parsedTeam.unshift({
        id: `imp_hc_${Date.now()}`,
        fullName: d.headCoach.trim(),
        role: parsedTeam.length > 0 || d.fitnessCoach || d.assistantCoach ? 'Director Técnico' : 'Profesor',
        isPrimary: true,
      });
    }
    if (d.fitnessCoach && !parsedTeam.some((m) => m.fullName.toLowerCase() === d.fitnessCoach.trim().toLowerCase())) {
      parsedTeam.push({
        id: `imp_pf_${Date.now()}`,
        fullName: d.fitnessCoach.trim(),
        role: 'Preparador Físico',
      });
    }
    if (d.assistantCoach && !parsedTeam.some((m) => m.fullName.toLowerCase() === d.assistantCoach.trim().toLowerCase())) {
      parsedTeam.push({
        id: `imp_at_${Date.now()}`,
        fullName: d.assistantCoach.trim(),
        role: 'Ayudante Técnico',
      });
    }
    const legacy = deriveLegacyCoachFields(parsedTeam, d.headCoach || 'Cuerpo Técnico', d.fitnessCoach || '');
    const record: CategoryDivisionRecord = {
      id: catId,
      institutionId: instId,
      disciplineId: discId,
      name: d.name,
      code: (d.code || d.name.slice(0, 6)).toUpperCase(),
      ageRangeLabel: d.birthYearRange || '',
      level: (d.level as CategoryDivisionRecord['level']) || 'Formativo',
      gender: (d.gender as CategoryDivisionRecord['gender']) || 'Mixto',
      minAge: 6,
      maxAge: 99,
      headCoach: legacy.headCoach,
      fitnessCoach: d.fitnessCoach || (legacy.fitnessCoach === 'A designar' ? '' : legacy.fitnessCoach),
      assistantCoach: legacy.assistantCoach,
      staffAssignmentMode: parsedTeam.length > 1 ? 'team' : 'single',
      technicalStaff: parsedTeam.length > 0 ? parsedTeam : undefined,
      venue: 'Sede Central',
      days: ['Lun', 'Mié', 'Vie'],
      timeRange: d.scheduleSummary || '18:00 - 19:30',
      capacity: Number(d.maxCapacity) || 30,
      enrolledOffset: 0,
      monthlyFeeARS: Number(d.monthlyFeeARS) || 0,
      status: (d.status as CategoryDivisionRecord['status']) || 'Abierta',
      archiveStatus: 'active',
      objectives: '',
      waitlist: [],
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    };
    callbacks.upsertCategory(record, callbacks.actorName, row.duplicate?.matchedEntityId ? 'editada' : 'creada');
    return {
      rowUid: row.rowUid,
      sheetName: row.sheetName,
      rowIndex: row.rowIndex,
      displayLabel: record.name,
      outcome: row.duplicate?.matchedEntityId ? 'updated' : 'created',
      relationsCreated: [`Disciplina: ${rc.disciplineName?.resolvedLabel || d.disciplineName}`],
      message: `Categoría "${record.name}" sincronizada.`,
      createdEntityId: record.id,
    };
  }

  if (moduleId === 'grupos') {
    const catId = rc.categoryName?.resolvedId || catalogs.categories[0]?.id;
    const catObj = catalogs.categories.find((c) => c.id === catId);
    if (!catObj) {
      return {
        rowUid: row.rowUid,
        sheetName: row.sheetName,
        rowIndex: row.rowIndex,
        displayLabel: d.name,
        outcome: 'rejected',
        relationsCreated: [],
        message: 'Categoría destino no encontrada para el grupo.',
      };
    }
    const existingGroups = catObj.groups || [];
    const grpId = sanitizeSafeDocId(`grp_${catObj.id}_${normalizeLookupToken(d.name)}`);
    const nextGroup: CategoryGroup = {
      id: grpId,
      name: d.name,
      level: d.level || catObj.level,
      schedule: d.schedule || catObj.timeRange,
      coach: d.coach || catObj.headCoach,
      maxAthletes: Number(d.maxAthletes) || 25,
      notes: d.notes || '',
    };
    const merged = existingGroups.some((g) => g.id === grpId)
      ? existingGroups.map((g) => (g.id === grpId ? nextGroup : g))
      : [...existingGroups, nextGroup];
    callbacks.updateCategoryGroups(catObj.id, merged, callbacks.actorName);
    return {
      rowUid: row.rowUid,
      sheetName: row.sheetName,
      rowIndex: row.rowIndex,
      displayLabel: `${catObj.name} · ${nextGroup.name}`,
      outcome: 'created',
      relationsCreated: [`Categoría: ${catObj.name}`],
      message: `Grupo "${nextGroup.name}" incorporado.`,
      createdEntityId: grpId,
    };
  }

  if (moduleId === 'sedes_sucursales') {
    const branchCode =
      (normalizeLookupToken(d.name).replace(/\s+/g, '').slice(0, 4).toUpperCase() || 'BR') +
      '-' +
      String(Date.now()).slice(-2);
    const branch: InstitutionBranch = {
      id: sanitizeSafeDocId(`branch_${normalizeLookupToken(d.name)}_${Date.now().toString().slice(-4)}`),
      name: d.name,
      code: branchCode,
      address: d.address,
      isPrimary: d.isMain === 'Sí',
      active: true,
    };
    await callbacks.addBranchToInstitution(instId, branch);
    serverBranchesQueue.push(branch);
    return {
      rowUid: row.rowUid,
      sheetName: row.sheetName,
      rowIndex: row.rowIndex,
      displayLabel: branch.name,
      outcome: 'created',
      relationsCreated: [],
      message: `Sede "${branch.name}" agregada a la institución.`,
      createdEntityId: branch.id,
    };
  }

  if (moduleId === 'asistencias') {
    const mark = (d.mark === 'A' || d.mark === 'T' || d.mark === 'J' || d.mark === 'P' ? d.mark : 'P') as 'P' | 'T' | 'A' | 'J';
    const person = findPerson(d.personName, d.dni);
    const res = recordQuickAttendanceLocal({
      institutionId: instId,
      fullName: person?.fullName || d.personName,
      code: person?.legajoCode || d.dni || `ATT-${Date.now().toString().slice(-4)}`,
      dni: d.dni,
      sportName: rc.discipline?.resolvedLabel || d.discipline || 'General',
      categoryName: rc.category?.resolvedLabel || d.category || 'General',
      positionOrRole: person?.positionOrSpecialty || 'Deportista',
      feeStatus: 'Al día',
      mark: mark === 'A' || mark === 'J' ? mark : mark,
      note: d.notes || '',
      actorName: d.professorName || callbacks.actorName,
      method: 'Importación Masiva',
      professorName: d.professorName,
      turnSlot: d.turnSlot,
      dateISO: d.dateISO,
    });
    return {
      rowUid: row.rowUid,
      sheetName: row.sheetName,
      rowIndex: row.rowIndex,
      displayLabel: `${res.player.fullName} (${d.dateISO})`,
      outcome: 'created',
      relationsCreated: person ? [`Padrón: ${person.legajoCode}`] : [],
      message: `Asistencia marcada (${mark}) para ${d.dateISO}.`,
      createdEntityId: res.player.id,
    };
  }

  if (moduleId === 'inscripciones') {
    const key = `sportpro_enrollment_v2_${instId}`;
    const store = safeReadJson<{ records?: EnrollmentRecord[]; plans?: unknown[] }>(key, {
      records: [],
    });
    const records = Array.isArray(store.records) ? store.records : [];
    const id = sanitizeSafeDocId(`enr_${Date.now()}_${row.rowIndex}`);
    const legajoCode = `INS-${Math.floor(1000 + Math.random() * 8999)}`;
    const matchedPlan = catalogs.plans.find(
      (pl) => pl.id === rc.planName?.resolvedId || normalizeLookupToken(pl.name) === normalizeLookupToken(d.planName || '')
    ) || catalogs.plans[0];

    const record: EnrollmentRecord = {
      id,
      legajoCode,
      status: (d.status as EnrollmentRecord['status']) || 'Habilitado',
      enrollmentType: 'Nueva inscripción',
      enrollmentDateISO: d.enrollmentDateISO || nowISO.slice(0, 10),
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
      syncedToRoster: true,
      smartQrCode: `QR-${legajoCode}`,
      fullName: d.fullName,
      dni: normalizeDniDigits(d.dni),
      birthDateISO: d.birthDateISO || '2010-01-01',
      isMinor: true,
      gender: 'Otro',
      email: d.email || '',
      phone: d.phone || '',
      address: '',
      discipline: rc.discipline?.resolvedLabel || d.discipline || 'General',
      category: rc.category?.resolvedLabel || d.category || 'General',
      groupName: rc.groupName?.resolvedLabel || d.groupName || '',
      shirtSize: 'M',
      bloodType: 'O+',
      medicalInsurance: '',
      allergiesOrNotes: '',
      medicalClearanceStatus: 'Vigente',
      medicalExpiryISO: '2026-12-31',
      emergencyContactName: d.tutorName || d.fullName,
      emergencyContactPhone: d.tutorPhone || d.phone || '',
      tutorName: d.tutorName || '',
      tutorDni: '',
      tutorPhone: d.tutorPhone || '',
      tutorRelation: 'Tutor',
      planId: matchedPlan?.id || 'mensual',
      planName: matchedPlan?.name || d.planName || 'Plan Mensual',
      billingCycle: 'Mensual',
      baseFee: matchedPlan?.monthlyFee || 0,
      enrollmentFee: matchedPlan?.enrollmentFee || 0,
      discountPercent: 0,
      finalMonthlyFee: matchedPlan?.monthlyFee || 0,
      paymentMethod: 'Transferencia',
      firstPaymentStatus: 'Pagado',
      docs: [],
      signatureAccepted: true,
      notes: d.season ? `Temporada ${d.season}` : 'Importación masiva',
    };
    records.unshift(record);
    safeWriteJson(key, { ...store, records });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(ENROLLMENT_UPDATED_EVENT));
    }

    // Sync to Padrón Central too
    const pRes = await callbacks.upsertCentralPerson({
      fullName: d.fullName,
      profileKind: 'Deportista',
      roleTag: 'Atleta/Deportista',
      primaryDiscipline: record.discipline,
      disciplineIds: rc.discipline?.resolvedId ? [rc.discipline.resolvedId] : [],
      categoryId: rc.category?.resolvedId,
      categoryName: record.category,
      groupNames: record.groupName ? [record.groupName] : [],
      status: 'Habilitado',
      dni: d.dni,
      birthDateISO: d.birthDateISO || '2010-01-01',
      phone: d.phone || '',
      email: d.email || '',
      guardianName: d.tutorName,
      guardianPhone: d.tutorPhone,
      allowUpdateExisting: true,
    });

    await pushSubmoduleRecordToFirestore(instId, 'enrollment_records', {
      id,
      personId: pRes.person.id,
      recordType: 'legajo',
      title: record.fullName,
      status: record.status,
      payload: record as unknown as Record<string, unknown>,
    });

    return {
      rowUid: row.rowUid,
      sheetName: row.sheetName,
      rowIndex: row.rowIndex,
      displayLabel: record.fullName,
      outcome: 'created',
      relationsCreated: [`Padrón: ${pRes.person.legajoCode}`, `Disciplina: ${record.discipline}`],
      message: `Inscripción ${legajoCode} creada y vinculada al Padrón.`,
      createdEntityId: id,
    };
  }

  if (moduleId === 'cuerpo_tecnico_rrhh') {
    const key = `sportpro_hr_v2_${instId}`;
    const store = safeReadJson<HRStoreState>(key, { staff: [], payrolls: [], shifts: [], leaves: [] });
    const id = sanitizeSafeDocId(`hr_${Date.now()}_${row.rowIndex}`);
    const legajoCode = `STF-${Math.floor(100 + Math.random() * 899)}`;
    const staffRec: StaffMemberRecord = {
      id,
      legajoCode,
      fullName: d.fullName,
      dni: normalizeDniDigits(d.dni),
      cuil: d.cuil || '',
      roleTitle: rc.roleTitle?.resolvedLabel || d.roleTitle || 'Entrenador / DT',
      department: (d.department as StaffMemberRecord['department']) || 'Cuerpo Técnico',
      contractType: (d.contractType as StaffMemberRecord['contractType']) || 'Monotributo / Honorarios',
      status: (d.status as StaffMemberRecord['status']) || 'Activo',
      hourlyRateARS: 0,
      fixedMonthlyARS: 0,
      weeklyTargetHours: 20,
      loggedHoursMonth: 0,
      bankAlias: '',
      phone: d.phone || '',
      email: d.email || '',
      hireDateISO: d.hireDateISO || nowISO.slice(0, 10),
      assignedCategories: d.assignedCategories || d.discipline || 'General',
      certifications: [],
      updatedAtISO: nowISO,
    };
    store.staff.unshift(staffRec);
    safeWriteJson(key, store);

    const pRes = await callbacks.upsertCentralPerson({
      fullName: d.fullName,
      profileKind: staffRec.department === 'Salud & Ciencias' ? 'Staff Salud' : 'Cuerpo Técnico',
      roleTag: staffRec.roleTitle,
      ax02RoleCode: rc.roleTitle?.resolvedId,
      ax02RoleTitle: staffRec.roleTitle,
      professionalLicense: d.professionalLicense,
      sedeName: rc.sedeName?.resolvedLabel || d.sedeName,
      primaryDiscipline: rc.discipline?.resolvedLabel || d.discipline || 'General',
      categoryName: rc.assignedCategories?.resolvedLabel || d.assignedCategories || 'General',
      positionOrSpecialty: staffRec.roleTitle,
      status: 'Habilitado',
      dni: d.dni,
      birthDateISO: '1988-01-01',
      phone: d.phone || '',
      email: d.email || '',
      allowUpdateExisting: true,
    });

    await pushSubmoduleRecordToFirestore(instId, 'hr_records', {
      id,
      personId: pRes.person.id,
      recordType: 'staff',
      title: staffRec.fullName,
      status: staffRec.status,
      payload: staffRec as unknown as Record<string, unknown>,
    });

    return {
      rowUid: row.rowUid,
      sheetName: row.sheetName,
      rowIndex: row.rowIndex,
      displayLabel: staffRec.fullName,
      outcome: 'created',
      relationsCreated: [`Padrón Staff: ${pRes.person.legajoCode}`],
      message: `Alta de Staff RRHH (${staffRec.roleTitle}) sincronizada.`,
      createdEntityId: id,
    };
  }

  if (moduleId === 'contratos') {
    const key = `sportpro_contracts_v2_${instId}`;
    const store = safeReadJson<{ contracts: ContractRecord[]; transfers: unknown[] }>(key, {
      contracts: [],
      transfers: [],
    });
    const person = findPerson(d.personName, d.dni);
    const id = sanitizeSafeDocId(`ctr_${Date.now()}_${row.rowIndex}`);
    const rec: ContractRecord = {
      id,
      code: d.code || `CTR-${Math.floor(1000 + Math.random() * 8999)}`,
      personName: person?.fullName || d.personName,
      dni: normalizeDniDigits(d.dni),
      roleOrPosition: d.roleOrPosition || person?.positionOrSpecialty || 'Deportista',
      discipline: rc.discipline?.resolvedLabel || d.discipline || 'Fútbol',
      category: rc.category?.resolvedLabel || d.category || 'Primera',
      contractType: (d.contractType as ContractRecord['contractType']) || 'Formativo / Juvenil',
      status: (d.status as ContractRecord['status']) || 'Vigente',
      startDateISO: d.startDateISO || nowISO.slice(0, 10),
      endDateISO: d.endDateISO || '2026-12-31',
      currency: (d.currency as ContractRecord['currency']) || 'ARS',
      monthlyCompensation: Number(d.monthlyCompensation) || 0,
      signingBonus: 0,
      releaseClause: 0,
      federationPassCode: '',
      agentName: '',
      agentPhone: '',
      autoRenewClause: false,
      medicalClearanceOk: true,
      legalSigned: true,
      notes: 'Importado masivamente',
      milestones: [],
      history: [],
    };
    store.contracts.unshift(rec);
    safeWriteJson(key, store);
    await pushSubmoduleRecordToFirestore(instId, 'contract_records', {
      id,
      personId: person?.id,
      recordType: 'contract',
      title: `${rec.personName} (${rec.code})`,
      status: rec.status,
      payload: rec as unknown as Record<string, unknown>,
    });
    return {
      rowUid: row.rowUid,
      sheetName: row.sheetName,
      rowIndex: row.rowIndex,
      displayLabel: rec.personName,
      outcome: 'created',
      relationsCreated: person ? [`Padrón: ${person.legajoCode}`] : [],
      message: `Contrato ${rec.code} registrado.`,
      createdEntityId: id,
    };
  }

  if (moduleId === 'scouting') {
    const key = `sportpro_scouting_v2_${instId}`;
    const store = safeReadJson<ScoutingStoreState>(key, { prospects: [], tryouts: [] });
    const id = sanitizeSafeDocId(`sct_${Date.now()}_${row.rowIndex}`);
    const rec: ProspectRecord = {
      id,
      code: `SCT-${Math.floor(100 + Math.random() * 899)}`,
      fullName: d.fullName,
      dni: normalizeDniDigits(d.dni || ''),
      birthYear: Number(d.birthYear) || 2010,
      cityOrOrigin: d.cityOrOrigin || '',
      currentClub: d.currentClub || 'Libre',
      discipline: rc.discipline?.resolvedLabel || d.discipline || 'Fútbol',
      primaryPosition: d.primaryPosition || 'Polifuncional',
      secondaryPosition: '',
      dominantProfile: 'Derecho',
      heightCm: 0,
      weightKg: 0,
      targetCategory: rc.targetCategory?.resolvedLabel || d.targetCategory || 'Formativa',
      scoutAssigned: callbacks.actorName,
      stage: (d.stage as ProspectRecord['stage']) || 'Identificado',
      priority: (d.priority as ProspectRecord['priority']) || 'Seguimiento',
      medicalClearance: 'Pendiente',
      tutorContact: d.tutorContact || '',
      attributes: { tecnica: 7, tactica: 7, fisico: 7, velocidad: 7, mentalidad: 7, potencial: 8 },
      reports: [],
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    };
    store.prospects.unshift(rec);
    safeWriteJson(key, store);
    await pushSubmoduleRecordToFirestore(instId, 'scouting_records', {
      id,
      recordType: 'prospect',
      title: rec.fullName,
      status: rec.stage,
      payload: rec as unknown as Record<string, unknown>,
    });
    return {
      rowUid: row.rowUid,
      sheetName: row.sheetName,
      rowIndex: row.rowIndex,
      displayLabel: rec.fullName,
      outcome: 'created',
      relationsCreated: [],
      message: `Prospecto ${rec.code} registrado en Scouting.`,
      createdEntityId: id,
    };
  }

  if (moduleId === 'habilitaciones_pases') {
    const key = `sportpro_clearances_v2_${instId}`;
    const store = safeReadJson<ClearancesStoreState>(key, { clearances: [], passes: [] });
    const person = findPerson(d.personName, d.dni);
    const id = sanitizeSafeDocId(`clr_${Date.now()}_${row.rowIndex}`);
    const rec: ClearanceRecord = {
      id,
      code: `HAB-${Math.floor(100 + Math.random() * 899)}`,
      personName: person?.fullName || d.personName,
      dni: normalizeDniDigits(d.dni),
      discipline: rc.discipline?.resolvedLabel || d.discipline || 'Fútbol',
      category: rc.category?.resolvedLabel || d.category || 'General',
      licenseNumber: d.licenseNumber,
      status: (d.status as ClearanceRecord['status']) || 'Habilitado',
      licenseExpiryISO: d.licenseExpiryISO || '2026-12-31',
      medicalExpiryISO: d.medicalExpiryISO || '2026-12-31',
      insuranceExpiryISO: '2026-12-31',
      notes: 'Importado masivamente',
      requirements: {
        medicalOk: true,
        insuranceOk: true,
        idDocOk: true,
        federationCardOk: true,
        debtFreeOk: true,
      },
      logs: [],
    };
    store.clearances.unshift(rec);
    safeWriteJson(key, store);
    await pushSubmoduleRecordToFirestore(instId, 'clearance_records', {
      id,
      personId: person?.id,
      recordType: 'clearance',
      title: `${rec.personName} (${rec.licenseNumber})`,
      status: rec.status,
      payload: rec as unknown as Record<string, unknown>,
    });
    return {
      rowUid: row.rowUid,
      sheetName: row.sheetName,
      rowIndex: row.rowIndex,
      displayLabel: rec.personName,
      outcome: 'created',
      relationsCreated: person ? [`Padrón: ${person.legajoCode}`] : [],
      message: `Habilitación ${rec.licenseNumber} registrada.`,
      createdEntityId: id,
    };
  }

  if (moduleId === 'turnos_reservas') {
    const key = `sportpro_bookings_v2_${instId}`;
    const store = safeReadJson<BookingsStoreState>(key, {
      facilities: [],
      slots: [],
      rules: {
        autoPromoteWaitlist: true,
        cancelCutoffHours: 4,
        allowExternalGuests: true,
        requirePaymentToConfirm: false,
      },
    });
    const id = sanitizeSafeDocId(`slot_${Date.now()}_${row.rowIndex}`);
    const slot: BookingSlot = {
      id,
      facilityId: `fac_${normalizeLookupToken(d.facilityName)}`,
      facilityName: d.facilityName,
      zone: (d.zone as BookingSlot['zone']) || 'Salas & Smart Gym',
      activityTitle: d.activityTitle,
      dateISO: d.dateISO,
      startTime: d.startTime || '18:00',
      endTime: d.endTime || '19:00',
      coachName: d.coachName || callbacks.actorName,
      capacity: Number(d.capacity) || 20,
      price: Number(d.price) || 0,
      status: 'Abierto',
      notes: 'Turno importado',
      attendees: [],
    };
    store.slots.unshift(slot);
    safeWriteJson(key, store);
    return {
      rowUid: row.rowUid,
      sheetName: row.sheetName,
      rowIndex: row.rowIndex,
      displayLabel: `${slot.activityTitle} (${slot.dateISO})`,
      outcome: 'created',
      relationsCreated: [],
      message: 'Turno incorporado a la agenda de reservas.',
      createdEntityId: id,
    };
  }

  if (moduleId === 'eventos') {
    const key = `sportpro_events_v2_${instId}`;
    const events = safeReadJson<InstitutionalEvent[]>(key, []);
    const id = sanitizeSafeDocId(`ev_${Date.now()}_${row.rowIndex}`);
    const ev: InstitutionalEvent = {
      id,
      title: d.title,
      category: (d.category as InstitutionalEvent['category']) || 'Jornada & Clínica',
      status: 'Confirmado',
      dateISO: d.dateISO,
      startTime: d.startTime || '09:00',
      endTime: d.endTime || '12:00',
      venue: rc.venue?.resolvedLabel || d.venue || 'Sede Central',
      coordinator: d.coordinator || callbacks.actorName,
      capacity: Number(d.capacity) || 60,
      ticketPrice: 0,
      budgetCap: 0,
      description: 'Evento importado masivamente',
      registrations: [],
      tasks: [],
      staff: [],
      agenda: [],
      expenses: [],
    };
    events.unshift(ev);
    safeWriteJson(key, events);
    return {
      rowUid: row.rowUid,
      sheetName: row.sheetName,
      rowIndex: row.rowIndex,
      displayLabel: ev.title,
      outcome: 'created',
      relationsCreated: [],
      message: 'Evento institucional creado.',
      createdEntityId: id,
    };
  }

  if (moduleId === 'calendario') {
    const key = `sportpro_calendar_v2_${instId}`;
    const events = safeReadJson<CalendarEvent[]>(key, []);
    const id = sanitizeSafeDocId(`cal_${Date.now()}_${row.rowIndex}`);
    const cal: CalendarEvent = {
      id,
      title: d.title,
      type: (d.type as CalendarEvent['type']) || 'Entrenamiento',
      dateISO: d.dateISO,
      startTime: d.startTime || '18:00',
      endTime: d.endTime || '19:30',
      facility: d.facility || 'Cancha Principal',
      category: rc.category?.resolvedLabel || d.category || 'General',
      professor: d.professor || callbacks.actorName,
      status: (d.status as CalendarEvent['status']) || 'Programado',
      confirmedCount: 0,
      capacityCount: 25,
      checklist: [],
      source: 'local',
    };
    events.unshift(cal);
    safeWriteJson(key, events);
    return {
      rowUid: row.rowUid,
      sheetName: row.sheetName,
      rowIndex: row.rowIndex,
      displayLabel: cal.title,
      outcome: 'created',
      relationsCreated: [],
      message: `Actividad agendada para ${cal.dateISO}.`,
      createdEntityId: id,
    };
  }

  if (moduleId === 'partidos') {
    const key = `sportpro_partidos_sheets_v1_${instId}`;
    const matches = safeReadJson<MatchSheet[]>(key, []);
    const id = sanitizeSafeDocId(`mat_${Date.now()}_${row.rowIndex}`);
    const match: MatchSheet = {
      id,
      institutionId: instId,
      competition: d.tournament || 'Torneo Institucional',
      matchdayLabel: d.roundLabel || 'Fecha',
      category: rc.category?.resolvedLabel || d.category || 'General',
      dateStr: d.dateISO,
      kickoffTime: d.time || '10:00',
      stadium: d.stadium || 'Sede Central',
      venue: (d.venueType as MatchSheet['venue']) || 'Local',
      rivalName: d.opponent,
      rivalFormation: '4-4-2',
      rivalForm: '',
      rivalKeyThreats: '',
      tacticalPlan: '',
      formation: '4-3-3',
      phase: 'Previa',
      clockSeconds: 0,
      homeScore: 0,
      awayScore: 0,
      refereeMain: '',
      refereeAssist1: '',
      refereeAssist2: '',
      refereeFourth: '',
      refereeRating: 0,
      weather: 'Despejado',
      temperatureC: 20,
      arrivalTime: '',
      attendanceCount: 0,
      checklist: {
        planilla: false,
        indumentaria: false,
        arbitros: false,
        hidratacion: false,
        balones: false,
        seguridad: false,
      },
      stats: {
        possessionHome: 50,
        shotsHome: 0,
        shotsAway: 0,
        shotsOnTargetHome: 0,
        shotsOnTargetAway: 0,
        cornersHome: 0,
        cornersAway: 0,
        foulsHome: 0,
        foulsAway: 0,
        passAccuracyHome: 0,
        highRecoveriesHome: 0,
        xgHome: 0,
        xgAway: 0,
      },
      events: [],
      squad: [],
      postMatchSummary: '',
      updatedAt: nowISO,
    };
    matches.unshift(match);
    safeWriteJson(key, matches);
    return {
      rowUid: row.rowUid,
      sheetName: row.sheetName,
      rowIndex: row.rowIndex,
      displayLabel: `${match.category} vs ${match.rivalName}`,
      outcome: 'created',
      relationsCreated: [],
      message: `Partido programado (${match.dateStr}).`,
      createdEntityId: id,
    };
  }

  if (moduleId === 'instalaciones_inventario') {
    const key = `sportpro_instalaciones_v2_${instId}`;
    const store = safeReadJson<InstalacionesStoreState>(key, {
      spaces: [],
      maintenanceTickets: [],
      gymMembers: [],
      smartMachines: [],
      lockers: [],
      accessLogs: [],
      inventoryItems: [],
      inventoryLoans: [],
      kitDeliveries: [],
      kitStock: [],
      lostItems: [],
    });
    const id = sanitizeSafeDocId(`inv_${Date.now()}_${row.rowIndex}`);
    const item: InventoryItemRecord = {
      id,
      sku: d.sku,
      name: d.name,
      category: (d.category as InventoryItemRecord['category']) || 'Campo',
      qty: Number(d.qty) || 1,
      minStock: Number(d.minStock) || 2,
      warehouse: rc.warehouse?.resolvedLabel || d.warehouse || 'Utilería Central',
      holder: d.holder || 'Utilería',
      status: (d.status as InventoryItemRecord['status']) || 'Disponible',
      lastCheckISO: nowISO.slice(0, 10),
    };
    store.inventoryItems.unshift(item);
    safeWriteJson(key, store);
    return {
      rowUid: row.rowUid,
      sheetName: row.sheetName,
      rowIndex: row.rowIndex,
      displayLabel: `${item.sku} · ${item.name}`,
      outcome: 'created',
      relationsCreated: [],
      message: `Elemento incorporado al inventario (${item.qty} u.).`,
      createdEntityId: id,
    };
  }

  if (moduleId === 'finanzas_cuotas') {
    const key = `sportpro_finanzas_v2_${instId}`;
    const store = safeReadJson<{ ledger: FinanceLedgerEntry[] }>(key, { ledger: [] });
    if (!Array.isArray(store.ledger)) store.ledger = [];
    const id = sanitizeSafeDocId(`fin_${Date.now()}_${row.rowIndex}`);
    const entry: FinanceLedgerEntry = {
      id,
      dateISO: d.dateISO || nowISO.slice(0, 10),
      type: (d.type as FinanceLedgerEntry['type']) || 'Ingreso',
      category: d.category || 'Cuotas Sociales',
      concept: d.concept,
      paymentMethod: (d.paymentMethod as FinanceLedgerEntry['paymentMethod']) || 'Transferencia',
      amount: Number(d.amount) || 0,
      status: (d.status as FinanceLedgerEntry['status']) || 'Cobrado',
      receiptCode: d.receiptCode || `REC-${Math.floor(1000 + Math.random() * 8999)}`,
    };
    store.ledger.unshift(entry);
    safeWriteJson(key, store);
    return {
      rowUid: row.rowUid,
      sheetName: row.sheetName,
      rowIndex: row.rowIndex,
      displayLabel: entry.concept,
      outcome: 'created',
      relationsCreated: [],
      message: `Movimiento ${entry.type} por ARS$ ${entry.amount} registrado.`,
      createdEntityId: id,
    };
  }

  if (moduleId === 'ejercicios_planificaciones') {
    const key = `sportpro_exercises_v2_${instId}`;
    const exercises = safeReadJson<ExerciseCatalogItem[]>(key, []);
    const id = sanitizeSafeDocId(`ex_${Date.now()}_${row.rowIndex}`);
    const ex: ExerciseCatalogItem = {
      id,
      code: d.code || `EJ-${Math.floor(100 + Math.random() * 899)}`,
      name: d.name,
      blockType: (d.blockType as ExerciseCatalogItem['blockType']) || 'Fuerza & Potencia',
      discipline: rc.discipline?.resolvedLabel || d.discipline || 'General',
      category: rc.category?.resolvedLabel || d.category || 'General',
      sportId: rc.discipline?.resolvedId,
      categoryId: rc.category?.resolvedId,
      muscleGroup: d.muscleGroup || 'General',
      difficulty: (d.difficulty as ExerciseCatalogItem['difficulty']) || 'Intermedio',
      targetMetric: 'RPE',
      defaultDurationMin: Number(d.defaultDurationMin) || 15,
      defaultRpe: Number(d.defaultRpe) || 7,
      prRecord: '',
      progressionLabel: 'Estándar',
      equipment: d.equipment || 'Sin material',
      instructions: d.instructions || '',
      scope: 'institutional',
      status: 'publicado',
      institutionId: instId,
      isCustom: true,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
      progressionHistory: [],
    };
    exercises.unshift(ex);
    safeWriteJson(key, exercises);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sportpro-exercises-updated'));
    }
    return {
      rowUid: row.rowUid,
      sheetName: row.sheetName,
      rowIndex: row.rowIndex,
      displayLabel: ex.name,
      outcome: 'created',
      relationsCreated: rc.discipline?.resolvedId ? [`Disciplina: ${ex.discipline}`] : [],
      message: 'Ejercicio incorporado a la biblioteca institucional.',
      createdEntityId: id,
    };
  }

  // Fallback for equipos_convocatorias or registros_operacionales -> persisted cleanly via createModuleItem
  const targetModId =
    callbacks.operationalSubmoduleId ||
    (moduleId === 'equipos_convocatorias' ? 'convocatorias_citaciones' : 'gestion_universal');
  const modMeta = SYSTEM_MODULES.find((m) => m.id === targetModId);
  const createdId = await callbacks.createModuleItem({
    moduleId: targetModId,
    areaId: modMeta?.areaId || 'area_operaciones',
    title: d.title || d.name || d.fullName || 'Registro importado',
    subtitle: d.subtitle || d.opponent || d.playerNames || '',
    category: rc.category?.resolvedLabel || d.category || 'General',
    status: d.status || 'Activo',
    metricValue: d.metric || '',
    dateStr: d.dateISO || d.matchDateISO || nowISO.slice(0, 10),
  });
  return {
    rowUid: row.rowUid,
    sheetName: row.sheetName,
    rowIndex: row.rowIndex,
    displayLabel: d.title || d.name || 'Registro',
    outcome: 'created',
    relationsCreated: [],
    message: `Registro creado en ${modMeta?.title || modMeta?.shortTitle || targetModId}.`,
    createdEntityId: createdId,
  };
}
