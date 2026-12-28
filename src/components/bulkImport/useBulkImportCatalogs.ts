import { useCallback, useMemo } from 'react';
import { useSportPro } from '../../context/SportProContext';
import { ATHLONIX_ROLE_PROFILES } from '../../data/athlonixRoleCatalog';
import { ALL_ROLES } from '../../data/catalog';
import { resolveMonthSessions } from '../../lib/attendanceCalendar';
import { loadOrInitAttendanceSystem } from '../../lib/attendanceQuickSync';
import type { BulkImportExecutionCallbacks } from '../../lib/bulkImport/bulkImportExecutor';
import { normalizeDniDigits, normalizeLookupToken } from '../../lib/bulkImport/securitySanitizer';
import type { BulkImportCatalogSnapshot } from '../../lib/bulkImport/types';
import { loadEnrollmentStoreLocal } from '../../lib/enrollmentUtils';
import { useCentralPersonasRegistry } from '../../lib/personasFirestore';
import { useUnifiedCategoryRegistry } from '../../lib/unifiedCategorySync';

export function useBulkImportCatalogs(operationalSubmoduleId?: string) {
  const {
    user,
    effectiveRole,
    canEditContent,
    activeInstitution,
    moduleItems,
    createModuleItem,
    addBranchToInstitution,
    logAudit,
    addNotification,
    theme,
  } = useSportPro();

  const personasRegistry = useCentralPersonasRegistry(
    activeInstitution.id,
    user,
    effectiveRole,
    moduleItems
  );
  const categoryRegistry = useUnifiedCategoryRegistry(activeInstitution.id);

  const buildSnapshot = useCallback((): BulkImportCatalogSnapshot => {
    const instId = activeInstitution.id;
    const enrollmentState = loadEnrollmentStoreLocal(instId);
    const attSystem = loadOrInitAttendanceSystem(instId, user?.displayName);

    const existingAttendanceKeys = new Set<string>();
    const discByCatId = new Map<string, string>();
    categoryRegistry.categories.forEach((c) => {
      const disc = categoryRegistry.disciplines.find((d) => d.id === c.disciplineId);
      if (disc) {
        discByCatId.set(normalizeLookupToken(c.name), disc.name);
      }
    });

    for (const [monthKey, sesMap] of Object.entries(attSystem.attendanceMatrix || {})) {
      const [yStr, mStr] = monthKey.split('-');
      const year = Number(yStr) || attSystem.selectedYear;
      const month = Number(mStr) || attSystem.selectedMonth;
      const cfg = attSystem.monthConfigs[monthKey] ?? {
        monthKey,
        trainingWeekdays: attSystem.defaultTrainingWeekdays,
        manualSessions: [],
        excludedSessionKeys: [],
        sessionOverrides: {},
      };
      const sessions = resolveMonthSessions(year, month, cfg, attSystem.defaultTimeSlot);
      const sesById = new Map(sessions.map((s) => [s.id, s]));

      for (const [sesId, playerCells] of Object.entries(sesMap || {})) {
        const ses = sesById.get(sesId);
        const dateISO = ses?.dateISO || sesId.replace(/^ses_/, '');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) continue;
        for (const [playerId, cell] of Object.entries(playerCells || {})) {
          if (!cell?.mark) continue;
          const pl = attSystem.players.find((p) => p.id === playerId);
          if (!pl) continue;
          const dniDigits = normalizeDniDigits(pl.dni || '');
          const discName = pl.team || discByCatId.get(normalizeLookupToken(pl.category)) || '';
          const idPart = dniDigits || normalizeLookupToken(pl.fullName);
          if (idPart) {
            existingAttendanceKeys.add(
              `att:${idPart}:${dateISO}:${normalizeLookupToken(discName)}`
            );
          }
        }
      }
    }

    const groups = categoryRegistry.categories.flatMap((cat) => {
      const disc = categoryRegistry.disciplines.find((d) => d.id === cat.disciplineId);
      return (cat.groups || []).map((g) => ({
        id: g.id,
        name: g.name,
        categoryId: cat.id,
        categoryName: cat.name,
        disciplineId: cat.disciplineId,
        disciplineName: disc?.name || 'General',
      }));
    });

    const roleOptionsMap = new Map<
      string,
      { code: string; label: string; baseRole: typeof effectiveRole }
    >();
    ALL_ROLES.forEach((r) => {
      roleOptionsMap.set(r, { code: r, label: r, baseRole: r });
    });
    ATHLONIX_ROLE_PROFILES.forEach((p) => {
      roleOptionsMap.set(p.code, {
        code: p.code,
        label: p.title,
        baseRole: p.baseRole,
      });
    });

    return {
      institutionId: instId,
      institutionName: activeInstitution.name,
      branches: activeInstitution.branches || [],
      disciplines: categoryRegistry.disciplines,
      categories: categoryRegistry.categories,
      groups,
      persons: personasRegistry.persons,
      dossiers: personasRegistry.dossiers,
      familyLinks: personasRegistry.familyLinks,
      enrollments: enrollmentState.enrollments,
      plans: enrollmentState.plans,
      moduleItems: moduleItems.filter((m) => m.institutionId === instId && !m.deleted),
      roleOptions: Array.from(roleOptionsMap.values()),
      existingAttendanceKeys,
      operationalSubmoduleId,
    };
  }, [
    activeInstitution.id,
    activeInstitution.name,
    activeInstitution.branches,
    user?.displayName,
    categoryRegistry.disciplines,
    categoryRegistry.categories,
    personasRegistry.persons,
    personasRegistry.dossiers,
    personasRegistry.familyLinks,
    moduleItems,
    operationalSubmoduleId,
    effectiveRole,
  ]);

  const callbacks: BulkImportExecutionCallbacks = useMemo(
    () => ({
      institutionId: activeInstitution.id,
      institutionName: activeInstitution.name,
      actorUid: user?.uid || 'system',
      actorName: user?.displayName || 'Administrador',
      actorRole: effectiveRole,
      operationalSubmoduleId,
      upsertCentralPerson: personasRegistry.upsertCentralPerson,
      addPrivateDocument: personasRegistry.addPrivateDocument,
      upsertFamilyLink: personasRegistry.upsertFamilyLink,
      upsertDiscipline: categoryRegistry.upsertDiscipline,
      upsertCategory: categoryRegistry.upsertCategory,
      updateCategoryGroups: categoryRegistry.updateCategoryGroups,
      addBranchToInstitution,
      createModuleItem,
      logAudit,
      addNotification: (n) =>
        addNotification({
          title: n.title,
          body: n.body,
          level: n.priority === 'alta' ? 'warning' : 'info',
          moduleId: n.moduleId,
        }),
    }),
    [
      activeInstitution.id,
      activeInstitution.name,
      user?.uid,
      user?.displayName,
      effectiveRole,
      operationalSubmoduleId,
      personasRegistry.upsertCentralPerson,
      personasRegistry.addPrivateDocument,
      personasRegistry.upsertFamilyLink,
      categoryRegistry.upsertDiscipline,
      categoryRegistry.upsertCategory,
      categoryRegistry.updateCategoryGroups,
      addBranchToInstitution,
      createModuleItem,
      logAudit,
      addNotification,
    ]
  );

  return {
    user,
    effectiveRole,
    canEditContent,
    activeInstitution,
    theme,
    buildSnapshot,
    callbacks,
  };
}
