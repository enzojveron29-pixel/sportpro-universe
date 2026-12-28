import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { auth, db } from '../firebase';
import type { Institution, ModuleItem } from '../../types/sportpro';
import type { InstitutionalContextSnapshot } from './types';
import { getEvalStorageKey } from '../evaluacionFisicaProUtils';

/* ============================================================================
 * SPORTPRO AI CENTRAL — Recolector Cliente No-PII / No-Clínico
 * Agrega únicamente conteos y distribuciones estructurales por institución
 * desde los módulos reales (Firestore autorizado + caches locales existentes).
 * NUNCA recolecta subcolecciones `private`, DNI, teléfonos, correos, direcciones,
 * nombres de menores, contraseñas ni información médica/clínica personal.
 * ============================================================================ */

function safeParseJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function monthKeyFromISO(iso?: string): string {
  if (!iso || typeof iso !== 'string') return '';
  const m = iso.match(/^(\d{4}-\d{2})/);
  return m ? m[1] : '';
}

function currentMonthKey(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

function inc(map: Record<string, number>, key?: string): void {
  const k = String(key || '').trim();
  if (!k) return;
  map[k] = (map[k] || 0) + 1;
}

export interface CollectSnapshotOptions {
  activeInstitution: Institution;
  moduleItems: ModuleItem[];
  auditLogsCount: number;
  allowFirestore?: boolean;
}

export async function collectInstitutionalContextSnapshot(
  opts: CollectSnapshotOptions
): Promise<InstitutionalContextSnapshot> {
  const { activeInstitution, moduleItems, auditLogsCount, allowFirestore = true } = opts;
  const instId = activeInstitution.id;
  const thisYm = currentMonthKey();

  const snapshot: InstitutionalContextSnapshot = {
    institutionId: instId,
    institutionName: activeInstitution.name,
    capturedAtISO: new Date().toISOString(),
    sourceFlags: {},
    disciplines: [],
    categories: [],
    teams: [],
    personsSummary: {
      total: 0,
      athletes: 0,
      gymMembers: 0,
      coaches: 0,
      healthStaff: 0,
      admins: 0,
      parents: 0,
      active: 0,
      pending: 0,
      minorsCount: 0,
      byCategory: {},
      byDiscipline: {},
      byStatus: {},
      byProfileKind: {},
      monthlyCreated: {},
    },
    trainingsSummary: {
      totalWorkouts: 0,
      totalPlans: 0,
      totalExercises: 0,
      totalTacticalBoards: 0,
      byCategory: {},
      byTeam: {},
      byStatus: {},
      thisMonthCount: 0,
    },
    evaluationsSummary: {
      totalEvaluations: 0,
      evaluatedThisMonth: 0,
      evaluatedAthletesCount: 0,
      byType: {},
      byCategory: {},
      byMonth: {},
    },
    facilitiesSummary: {
      totalSpaces: 0,
      totalBookings: 0,
      activeBookings: 0,
      spacesByType: {},
      bookingsByStatus: {},
    },
    financeSummary: {
      totalEntries: 0,
      pendingFeesCount: 0,
      paidFeesCount: 0,
      incomeTotalArs: 0,
      expenseTotalArs: 0,
      currency: activeInstitution.currency || 'ARS$',
      hasRealFinancialData: false,
    },
    moduleItemsByModule: {},
    moduleItemsByArea: {},
    alertsSummary: {
      total: 0,
      open: 0,
      critical: 0,
    },
    recentAuditCount: auditLogsCount,
  };

  if (!instId || instId === 'global' || typeof window === 'undefined') {
    return snapshot;
  }

  // 1. Aggregate ModuleItems scoped strictly to activeInstitution (skip soft-deleted)
  const scopedItems = moduleItems.filter((item) => item.institutionId === instId && !item.deleted);
  for (const item of scopedItems) {
    inc(snapshot.moduleItemsByModule, item.moduleId);
    inc(snapshot.moduleItemsByArea, item.areaId);
    if (item.moduleId === 'espacios' || item.moduleId === 'instalaciones') {
      snapshot.facilitiesSummary.totalSpaces += 1;
      inc(snapshot.facilitiesSummary.spacesByType, item.category || 'Espacio');
    }
    if (item.moduleId === 'turnos' || item.moduleId === 'reservas') {
      snapshot.facilitiesSummary.totalBookings += 1;
      const st = String(item.status || 'Activa');
      inc(snapshot.facilitiesSummary.bookingsByStatus, st);
      if (/activ|confirm|vigente|pend/i.test(st)) {
        snapshot.facilitiesSummary.activeBookings += 1;
      }
    }
    if (item.moduleId === 'alertas') {
      snapshot.alertsSummary.total += 1;
      if (!/resuel|cerrad/i.test(String(item.status || ''))) {
        snapshot.alertsSummary.open += 1;
      }
      if (/crit|alta|urgent/i.test(String(item.status || '') + ' ' + String(item.category || ''))) {
        snapshot.alertsSummary.critical += 1;
      }
    }
    if (/cuot|tesorer|finanz|caja|pago|ingreso|egreso/.test(item.moduleId)) {
      snapshot.financeSummary.totalEntries += 1;
      snapshot.financeSummary.hasRealFinancialData = true;
      const numericRaw = String(item.metricValue || '').replace(/[^\d.-]/g, '');
      const amt = numericRaw ? Number(numericRaw) : 0;
      if (Number.isFinite(amt) && amt > 0) {
        if (/egres|gasto|pago.*prof|honorari/i.test(item.title + ' ' + (item.category || ''))) {
          snapshot.financeSummary.expenseTotalArs += amt;
        } else {
          snapshot.financeSummary.incomeTotalArs += amt;
        }
      }
      if (/pend|mora|vencid/i.test(String(item.status || ''))) {
        snapshot.financeSummary.pendingFeesCount += 1;
      } else if (/pag|aprob|al d/i.test(String(item.status || ''))) {
        snapshot.financeSummary.paidFeesCount += 1;
      }
    }
  }

  // 2. Local Unified Categories Store (safe non-PII taxonomy)
  const localCatStore = safeParseJson<{
    disciplines?: Array<{ id: string; name: string; status?: string }>;
    categories?: Array<{
      id: string;
      name: string;
      disciplineId?: string;
      disciplineName?: string;
      archiveStatus?: string;
      groups?: Array<{ id: string; name?: string; athleteIds?: string[] }>;
      athleteIds?: string[];
      coachIds?: string[];
    }>;
  }>(localStorage.getItem(`sportpro_categories_v2_${instId}`));

  if (localCatStore) {
    snapshot.sourceFlags.localCategories = true;
    const catArr = Array.isArray(localCatStore.categories) ? localCatStore.categories : [];
    const discArr = Array.isArray(localCatStore.disciplines) ? localCatStore.disciplines : [];
    const discNameById = new Map(discArr.map((d) => [d.id, d.name]));

    for (const d of discArr) {
      snapshot.disciplines.push({
        id: d.id,
        name: d.name,
        status: d.status || 'Activa',
        categoryCount: catArr.filter((c) => c.disciplineId === d.id).length,
      });
    }
    for (const c of catArr) {
      const discName = c.disciplineName || (c.disciplineId ? discNameById.get(c.disciplineId) : '') || 'General';
      const groups = Array.isArray(c.groups) ? c.groups : [];
      snapshot.categories.push({
        id: c.id,
        name: c.name,
        disciplineId: c.disciplineId,
        disciplineName: discName,
        archiveStatus: c.archiveStatus || 'active',
        groupsCount: groups.length,
        athleteCount: Array.isArray(c.athleteIds) ? c.athleteIds.length : undefined,
        coachCount: Array.isArray(c.coachIds) ? c.coachIds.length : undefined,
      });
      for (const g of groups) {
        snapshot.teams.push({
          id: g.id,
          name: g.name || `${c.name} — Grupo`,
          categoryName: c.name,
          disciplineName: discName,
          membersCount: Array.isArray(g.athleteIds) ? g.athleteIds.length : 0,
        });
      }
    }
  }

  // 3. Local Planning / Trainings Store
  const localPlanning = safeParseJson<{
    macrocycles?: unknown[];
    mesocycles?: unknown[];
    microcycles?: unknown[];
    sessions?: Array<{
      id?: string;
      categoryName?: string;
      category?: string;
      teamName?: string;
      dateISO?: string;
      status?: string;
    }>;
  }>(localStorage.getItem(`sportpro_planning_v2_${instId}`));

  if (localPlanning) {
    snapshot.sourceFlags.localTrainings = true;
    const plansCount =
      (localPlanning.macrocycles?.length || 0) +
      (localPlanning.mesocycles?.length || 0) +
      (localPlanning.microcycles?.length || 0);
    snapshot.trainingsSummary.totalPlans += plansCount;
    for (const s of localPlanning.sessions || []) {
      snapshot.trainingsSummary.totalWorkouts += 1;
      inc(snapshot.trainingsSummary.byCategory, s.categoryName || s.category || 'Sin categoría');
      if (s.teamName) inc(snapshot.trainingsSummary.byTeam, s.teamName);
      inc(snapshot.trainingsSummary.byStatus, s.status || 'Planificada');
      if (monthKeyFromISO(s.dateISO) === thisYm) {
        snapshot.trainingsSummary.thisMonthCount += 1;
      }
    }
  }

  // 4. Local Physical Evaluations Store (strictly non-clinical aggregate counts!)
  const localEval = safeParseJson<{
    records?: Array<{
      athleteId?: string;
      testCategory?: string;
      testName?: string;
      category?: string;
      dateISO?: string;
    }>;
  }>(localStorage.getItem(getEvalStorageKey(instId)));

  if (localEval && Array.isArray(localEval.records)) {
    snapshot.sourceFlags.localEvaluations = true;
    const uniqueAthletes = new Set<string>();
    for (const r of localEval.records) {
      snapshot.evaluationsSummary.totalEvaluations += 1;
      if (r.athleteId) uniqueAthletes.add(r.athleteId);
      const ym = monthKeyFromISO(r.dateISO);
      if (ym) inc(snapshot.evaluationsSummary.byMonth, ym);
      if (ym === thisYm) snapshot.evaluationsSummary.evaluatedThisMonth += 1;
      inc(snapshot.evaluationsSummary.byType, r.testCategory || r.testName || 'Test físico');
      inc(snapshot.evaluationsSummary.byCategory, r.category || 'Sin categoría');
    }
    snapshot.evaluationsSummary.evaluatedAthletesCount = uniqueAthletes.size;
  }

  // 5. Local Tactical Arena boards count
  const localTactical = safeParseJson<{ boards?: unknown[]; plays?: unknown[] }>(
    localStorage.getItem(`sportpro_tactical_arena_v2_${instId}`)
  );
  if (localTactical) {
    snapshot.sourceFlags.localTactical = true;
    snapshot.trainingsSummary.totalTacticalBoards =
      (Array.isArray(localTactical.boards) ? localTactical.boards.length : 0) +
      (Array.isArray(localTactical.plays) ? localTactical.plays.length : 0);
  }

  // 6. Optional bounded Firestore reads (ONLY when authenticated & verified; NEVER reads `private` subcollections!)
  if (allowFirestore && auth.currentUser?.emailVerified) {
    try {
      const personsSnap = await getDocs(
        query(collection(db, 'persons'), where('institutionId', '==', instId), limit(250))
      );
      if (!personsSnap.empty) {
        snapshot.sourceFlags.firestorePersons = true;
        snapshot.personsSummary.total = personsSnap.size;
        for (const docSnap of personsSnap.docs) {
          const data = docSnap.data() as Record<string, unknown>;
          const kind = String(data.profileKind || data.role || 'Otro');
          inc(snapshot.personsSummary.byProfileKind, kind);
          if (/deport|atlet|jugador/i.test(kind)) snapshot.personsSummary.athletes += 1;
          else if (/gym|socio|client/i.test(kind)) snapshot.personsSummary.gymMembers += 1;
          else if (/coach|entren|prof|dt|tecnic|prepar/i.test(kind)) snapshot.personsSummary.coaches += 1;
          else if (/salud|medic|kine|nutri|fisio/i.test(kind)) snapshot.personsSummary.healthStaff += 1;
          else if (/admin|presid|dirig|staff/i.test(kind)) snapshot.personsSummary.admins += 1;
          else if (/famil|tutor|padr|madr/i.test(kind)) snapshot.personsSummary.parents += 1;

          const status = String(data.eligibilityStatus || data.status || 'Activo');
          inc(snapshot.personsSummary.byStatus, status);
          if (/activ|habilit|aprob/i.test(status)) snapshot.personsSummary.active += 1;
          else if (/pend/i.test(status)) snapshot.personsSummary.pending += 1;

          if (data.isMinor === true) snapshot.personsSummary.minorsCount += 1;
          if (typeof data.primaryCategory === 'string') inc(snapshot.personsSummary.byCategory, data.primaryCategory);
          if (typeof data.primaryDiscipline === 'string') inc(snapshot.personsSummary.byDiscipline, data.primaryDiscipline);
          if (typeof data.createdAtISO === 'string') {
            inc(snapshot.personsSummary.monthlyCreated!, monthKeyFromISO(data.createdAtISO));
          }
        }
      }
    } catch {
      // Permission-safe silent fallback (e.g. non-staff role)
    }

    try {
      const workoutsSnap = await getDocs(
        query(collection(db, 'dailyWorkouts'), where('institutionId', '==', instId), limit(150))
      );
      if (!workoutsSnap.empty) {
        snapshot.sourceFlags.firestoreWorkouts = true;
        // Prefer Firestore workout count if greater than local snapshot
        if (workoutsSnap.size > snapshot.trainingsSummary.totalWorkouts) {
          snapshot.trainingsSummary.totalWorkouts = workoutsSnap.size;
          snapshot.trainingsSummary.byCategory = {};
          snapshot.trainingsSummary.byStatus = {};
          snapshot.trainingsSummary.thisMonthCount = 0;
          for (const d of workoutsSnap.docs) {
            const w = d.data() as Record<string, unknown>;
            inc(snapshot.trainingsSummary.byCategory, String(w.category || w.categoryName || 'General'));
            inc(snapshot.trainingsSummary.byStatus, String(w.status || 'Activa'));
            if (typeof w.teamName === 'string') inc(snapshot.trainingsSummary.byTeam, w.teamName);
            if (monthKeyFromISO(String(w.dateISO || w.createdAt || '')) === thisYm) {
              snapshot.trainingsSummary.thisMonthCount += 1;
            }
          }
        }
      }
    } catch {
      // silent fallback
    }

    try {
      const exSnap = await getDocs(
        query(collection(db, 'exercises'), where('institutionId', '==', instId), limit(200))
      );
      if (!exSnap.empty) {
        snapshot.sourceFlags.firestoreExercises = true;
        snapshot.trainingsSummary.totalExercises = exSnap.size;
      }
    } catch {
      // silent fallback
    }
  }

  return snapshot;
}
