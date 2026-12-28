import { setCloudLocalItem } from './cloudLocalWrite';
import { ModuleItem } from '../types/sportpro';
import { CategoryDivisionRecord } from './categoriesUtils';
import { loadOrInitAttendanceSystem } from './attendanceQuickSync';
import { BookingsStoreState, BookingSlot, FacilityResource } from './bookingsUtils';
import { CompetitionRecord } from './competenciasUtils';
import { HRStoreState, StaffMemberRecord } from './hrUtils';
import { FacilitySpaceRecord } from './instalacionesUtils';
import { PersonasStoreState, extractDniFromText, extractLegajoFromText } from './personasUtils';
import {
  EvaluationTestRecord,
  GpsSessionRecord,
  ProgressionPRRecord,
  SaludStoreState,
  SleepCircadianEntry,
  WellnessCheckIn,
} from './saludUtils';
import { PlannedSession } from './planningUtils';

export interface IntegratedPersonRecord {
  id: string;
  fullName: string;
  dni: string;
  legajoCode: string;
  profileKind: string;
  category: string;
  discipline: string;
  positionOrSpecialty: string;
  status: string;
  medicalStatus: string;
  attendancePct: number | null;
  attendancePresentCount: number;
  attendanceTotalCount: number;
  tutorName: string;
  tutorPhone: string;
  phone: string;
  email: string;
}

export interface IntegratedStaffMember {
  id: string;
  fullName: string;
  roleTitle: string;
  department: string;
  assignedCategories: string;
  source: 'rrhh' | 'padron' | 'categorias';
}

export interface IntegratedFacilitySpace {
  id: string;
  name: string;
  venue: string;
  type: string;
  capacity: number;
  status: string;
}

export interface IntegratedExternalCompetition {
  id: string;
  title: string;
  kind: 'Competencia' | 'Partido' | 'Evento';
  dateISO: string;
  venue: string;
  categoryName: string;
  discipline: string;
  status: string;
  sourceModule: string;
}

export interface IntegratedDocumentRef {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  dateStr: string;
  status: string;
}

function safeParseJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function collectIntegratedAttendanceMap(
  institutionId: string
): Record<string, { present: number; total: number; pct: number }> {
  const map: Record<string, { present: number; total: number; pct: number }> = {};
  try {
    const sys = loadOrInitAttendanceSystem(institutionId);
    const matrix = sys.attendanceMatrix || {};
    const playerById = new Map(sys.players.map((p) => [p.id, p]));

    Object.values(matrix).forEach((monthCells) => {
      Object.entries(monthCells || {}).forEach(([playerId, sessionsMap]) => {
        const player = playerById.get(playerId);
        const nameKey = (player?.fullName || '').trim().toLowerCase();
        if (!nameKey) return;
        const curr = map[nameKey] || { present: 0, total: 0, pct: 0 };
        Object.values(sessionsMap || {}).forEach((cell) => {
          if (!cell || !cell.mark) return;
          curr.total += 1;
          if (cell.mark === 'P' || cell.mark === 'T' || cell.mark === 'J') {
            curr.present += 1;
          }
        });
        curr.pct = curr.total > 0 ? Math.round((curr.present / curr.total) * 100) : 0;
        map[nameKey] = curr;
      });
    });
  } catch {
    // ignore
  }
  return map;
}

export function collectIntegratedRoster(
  institutionId: string,
  moduleItems: ModuleItem[]
): IntegratedPersonRecord[] {
  const personasStore = safeParseJson<PersonasStoreState>(
    localStorage.getItem(`sportpro_personas_v2_${institutionId}`)
  );
  const profilesMap = personasStore?.profiles || {};
  const attendanceByName = collectIntegratedAttendanceMap(institutionId);

  const byId = new Map<string, IntegratedPersonRecord>();

  // 1. Padrón Central (moduleItems where moduleId === 'personas')
  moduleItems
    .filter((m) => !m.deleted && m.institutionId === institutionId && m.moduleId === 'personas')
    .forEach((m) => {
      const ext = profilesMap[m.id];
      const nameKey = m.title.trim().toLowerCase();
      const att = attendanceByName[nameKey];
      byId.set(m.id, {
        id: m.id,
        fullName: m.title,
        dni: ext?.dni || extractDniFromText(m.subtitle) || '',
        legajoCode: ext?.legajoCode || extractLegajoFromText(m.subtitle, m.id),
        profileKind: ext?.profileKind || 'Deportista',
        category: m.category || 'Sin categoría',
        discipline: m.subtitle?.split('·')[0]?.trim() || m.category || 'General',
        positionOrSpecialty: ext?.positionOrSpecialty || 'Sin especificar',
        status: m.status || 'Activo',
        medicalStatus: ext?.medicalStatus || 'Pendiente',
        attendancePct: att ? att.pct : typeof ext?.attendancePct === 'number' ? ext.attendancePct : null,
        attendancePresentCount: att?.present || 0,
        attendanceTotalCount: att?.total || 0,
        tutorName: ext?.tutorName || '',
        tutorPhone: ext?.tutorPhone || '',
        phone: ext?.phone || '',
        email: ext?.email || '',
      });
    });

  // 2. Central Personas Firestore cache if present and not already in moduleItems
  const centralCached = safeParseJson<Array<Record<string, unknown>>>(
    localStorage.getItem(`sportpro_central_personas_v1_${institutionId}`)
  );
  if (Array.isArray(centralCached)) {
    centralCached.forEach((p) => {
      const id = String(p.id || p.personId || '');
      const fullName = String(p.fullName || p.name || p.title || '').trim();
      if (!id || !fullName || byId.has(id)) return;
      const att = attendanceByName[fullName.toLowerCase()];
      byId.set(id, {
        id,
        fullName,
        dni: String(p.dni || ''),
        legajoCode: String(p.legajoCode || `USR-${id.slice(-4).toUpperCase()}`),
        profileKind: String(p.profileKind || p.role || 'Deportista'),
        category: String(p.category || 'Sin categoría'),
        discipline: String(p.discipline || 'General'),
        positionOrSpecialty: String(p.positionOrSpecialty || 'Sin especificar'),
        status: String(p.status || 'Activo'),
        medicalStatus: String(p.medicalStatus || 'Pendiente'),
        attendancePct: att ? att.pct : null,
        attendancePresentCount: att?.present || 0,
        attendanceTotalCount: att?.total || 0,
        tutorName: String(p.tutorName || ''),
        tutorPhone: String(p.tutorPhone || ''),
        phone: String(p.phone || ''),
        email: String(p.email || ''),
      });
    });
  }

  return Array.from(byId.values()).sort((a, b) => a.fullName.localeCompare(b.fullName, 'es'));
}

export function collectIntegratedStaff(
  institutionId: string,
  allCategories: CategoryDivisionRecord[],
  moduleItems: ModuleItem[]
): IntegratedStaffMember[] {
  const byName = new Map<string, IntegratedStaffMember>();

  // 1. HR store
  const hrStore = safeParseJson<HRStoreState>(
    localStorage.getItem(`sportpro_hr_v2_${institutionId}`)
  );
  (hrStore?.staff || []).forEach((st: StaffMemberRecord) => {
    const key = st.fullName.trim().toLowerCase();
    if (!key) return;
    byName.set(key, {
      id: st.id,
      fullName: st.fullName,
      roleTitle: st.roleTitle,
      department: st.department,
      assignedCategories: st.assignedCategories || '',
      source: 'rrhh',
    });
  });

  // 2. Personas extended with staff profiles
  const personasStore = safeParseJson<PersonasStoreState>(
    localStorage.getItem(`sportpro_personas_v2_${institutionId}`)
  );
  moduleItems
    .filter((m) => !m.deleted && m.institutionId === institutionId && m.moduleId === 'personas')
    .forEach((m) => {
      const ext = personasStore?.profiles?.[m.id];
      const isStaff =
        ext?.profileKind === 'Cuerpo Técnico' ||
        ext?.profileKind === 'Staff Salud' ||
        ext?.profileKind === 'Directivo / Admin' ||
        /dt|entrenador|profesor|preparador|kine|coord/i.test(`${m.subtitle} ${m.category}`);
      if (!isStaff) return;
      const key = m.title.trim().toLowerCase();
      if (!byName.has(key)) {
        byName.set(key, {
          id: m.id,
          fullName: m.title,
          roleTitle: ext?.positionOrSpecialty || ext?.profileKind || 'Cuerpo Técnico',
          department: 'Cuerpo Técnico',
          assignedCategories: m.category || '',
          source: 'padron',
        });
      }
    });

  // 3. Categories headCoach, fitnessCoach, staffAssignments
  allCategories.forEach((cat) => {
    const addCoach = (name?: string, role = 'Entrenador') => {
      const clean = (name || '').trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!byName.has(key)) {
        byName.set(key, {
          id: `cat_staff_${key.replace(/[^a-z0-9]/g, '_')}`,
          fullName: clean,
          roleTitle: role,
          department: 'Cuerpo Técnico',
          assignedCategories: cat.name,
          source: 'categorias',
        });
      }
    };
    addCoach(cat.headCoach, 'Director Técnico / Entrenador');
    addCoach(cat.fitnessCoach, 'Preparador Físico');
    (cat.technicalStaff || []).forEach((st) => addCoach(st.fullName, st.role));
  });

  return Array.from(byName.values()).sort((a, b) => a.fullName.localeCompare(b.fullName, 'es'));
}

export function collectIntegratedFacilitiesAndBookings(institutionId: string): {
  spaces: IntegratedFacilitySpace[];
  bookingSlots: BookingSlot[];
  bookingFacilities: FacilityResource[];
} {
  const instRaw = safeParseJson<{ spaces?: FacilitySpaceRecord[] }>(
    localStorage.getItem(`sportpro_instalaciones_v2_${institutionId}`)
  );
  const bookingsRaw = safeParseJson<BookingsStoreState>(
    localStorage.getItem(`sportpro_bookings_v2_${institutionId}`)
  );

  const spaces: IntegratedFacilitySpace[] = (instRaw?.spaces || []).map((s) => ({
    id: s.id,
    name: s.name,
    venue: s.venue,
    type: s.type,
    capacity: s.capacity,
    status: s.status,
  }));

  (bookingsRaw?.facilities || []).forEach((f) => {
    if (!spaces.some((sp) => sp.name.toLowerCase() === f.name.toLowerCase())) {
      spaces.push({
        id: f.id,
        name: f.name,
        venue: f.zone,
        type: f.zone,
        capacity: f.defaultCapacity,
        status: f.active ? 'Operativa' : 'Inactiva',
      });
    }
  });

  return {
    spaces,
    bookingSlots: bookingsRaw?.slots || [],
    bookingFacilities: bookingsRaw?.facilities || [],
  };
}

export function reserveBookingSlotForPlannedSession(params: {
  institutionId: string;
  session: PlannedSession;
  athleteCount: number;
}): { ok: boolean; slotId?: string; message: string } {
  const { institutionId, session, athleteCount } = params;
  const key = `sportpro_bookings_v2_${institutionId}`;
  const existing = safeParseJson<BookingsStoreState>(localStorage.getItem(key)) || {
    facilities: [],
    slots: [],
    rules: {
      autoPromoteWaitlist: true,
      cancelCutoffHours: 4,
      allowExternalGuests: true,
      requirePaymentToConfirm: false,
    },
  };

  const parts = (session.timeRange || '17:00 - 18:30').split('-').map((p) => p.trim());
  const startTime = /^\d{2}:\d{2}$/.test(parts[0] || '') ? parts[0] : '17:00';
  const endTime = /^\d{2}:\d{2}$/.test(parts[1] || '') ? parts[1] : '18:30';

  const clash = existing.slots.find(
    (s) =>
      s.dateISO === session.dateISO &&
      s.facilityName.toLowerCase() === (session.venue || '').toLowerCase() &&
      s.startTime === startTime &&
      s.id !== session.linkedBookingSlotId
  );

  if (clash) {
    return {
      ok: false,
      message: `El espacio "${session.venue}" ya tiene el turno "${clash.activityTitle}" el ${session.dateISO} a las ${startTime}.`,
    };
  }

  let facility = existing.facilities.find(
    (f) => f.name.toLowerCase() === (session.venue || '').toLowerCase()
  );
  const nextFacilities = [...existing.facilities];
  if (!facility) {
    facility = {
      id: `fac_plan_${Date.now()}`,
      name: session.venue || 'Campo Principal',
      zone: 'Canchas & Campos',
      defaultCapacity: Math.max(20, athleteCount || 24),
      hourlyRate: 0,
      surfaceOrEquipment: session.categoryName,
      active: true,
    };
    nextFacilities.push(facility);
  }

  const slotId = session.linkedBookingSlotId || `slot_plan_${session.id}`;
  const newSlot: BookingSlot = {
    id: slotId,
    facilityId: facility.id,
    facilityName: facility.name,
    zone: facility.zone,
    activityTitle: `${session.title} (${session.categoryName})`,
    dateISO: session.dateISO,
    startTime,
    endTime,
    coachName: session.responsible || 'Cuerpo Técnico',
    capacity: Math.max(20, athleteCount || facility.defaultCapacity),
    price: 0,
    billingPeriod: 'dia',
    status: 'Abierto',
    notes: `Sincronizado desde Planificaciones · ${session.objective}`,
    attendees: [],
  };

  const nextSlots = [
    ...existing.slots.filter((s) => s.id !== slotId),
    newSlot,
  ];

  try {
    setCloudLocalItem(
      key,
      JSON.stringify({
        ...existing,
        facilities: nextFacilities,
        slots: nextSlots,
      })
    );
    window.dispatchEvent(new CustomEvent('sportpro-bookings-updated'));
  } catch {
    return { ok: false, message: 'No se pudo guardar en el almacenamiento local de Turnos.' };
  }

  return {
    ok: true,
    slotId,
    message: `Espacio "${facility.name}" reservado en Gestor de Turnos para el ${session.dateISO} (${startTime}-${endTime}).`,
  };
}

export function detectScheduleAndVenueConflicts(params: {
  sessions: PlannedSession[];
  bookingSlots: BookingSlot[];
  candidateSession: PlannedSession;
  targetDateISO: string;
}): string[] {
  const { sessions, bookingSlots, candidateSession, targetDateISO } = params;
  const conflicts: string[] = [];
  if (candidateSession.isRestDay) return conflicts;

  sessions.forEach((other) => {
    if (other.id === candidateSession.id || other.isRestDay) return;
    if (other.dateISO !== targetDateISO) return;
    if (other.timeRange !== candidateSession.timeRange) return;
    if (other.venue && candidateSession.venue && other.venue.toLowerCase() === candidateSession.venue.toLowerCase()) {
      conflicts.push(`Espacio "${other.venue}" ya ocupado por "${other.title}" (${other.timeRange}).`);
    }
    if (other.responsible && candidateSession.responsible && other.responsible.toLowerCase() === candidateSession.responsible.toLowerCase()) {
      conflicts.push(`Entrenador "${other.responsible}" ya asignado a "${other.title}" (${other.timeRange}).`);
    }
  });

  const candStart = (candidateSession.timeRange || '').split('-')[0]?.trim();
  bookingSlots.forEach((slot) => {
    if (slot.id === candidateSession.linkedBookingSlotId) return;
    if (slot.dateISO !== targetDateISO) return;
    if (
      slot.facilityName.toLowerCase() === (candidateSession.venue || '').toLowerCase() &&
      (!candStart || slot.startTime === candStart)
    ) {
      conflicts.push(`Turno existente en "${slot.facilityName}" (${slot.activityTitle} · ${slot.startTime}).`);
    }
  });

  return conflicts;
}

export function collectIntegratedSaludData(institutionId: string): {
  evaluations: EvaluationTestRecord[];
  progressions: ProgressionPRRecord[];
  wellnessLogs: WellnessCheckIn[];
  sleepLogs: SleepCircadianEntry[];
  gpsSessions: GpsSessionRecord[];
} {
  const raw = safeParseJson<Partial<SaludStoreState>>(
    localStorage.getItem(`sportpro_salud_v2_${institutionId}`)
  );
  return {
    evaluations: Array.isArray(raw?.evaluations) ? raw.evaluations : [],
    progressions: Array.isArray(raw?.progressions) ? raw.progressions : [],
    wellnessLogs: Array.isArray(raw?.wellnessLogs) ? raw.wellnessLogs : [],
    sleepLogs: Array.isArray(raw?.sleepLogs) ? raw.sleepLogs : [],
    gpsSessions: Array.isArray(raw?.gpsSessions) ? raw.gpsSessions : [],
  };
}

export function collectIntegratedExternalCompetitions(
  institutionId: string,
  moduleItems: ModuleItem[]
): IntegratedExternalCompetition[] {
  const list: IntegratedExternalCompetition[] = [];

  // 1. Competencias store
  const compStore = safeParseJson<{
    competitions?: CompetitionRecord[];
    matches?: Array<{ competitionId: string; dateStr: string; stadium?: string }>;
  }>(
    localStorage.getItem(`sp_competencias_store_v1_${institutionId}`)
  );
  (compStore?.competitions || []).forEach((c) => {
    const firstMatch = (compStore?.matches || []).find((m) => m.competitionId === c.id);
    const dateISO =
      firstMatch?.dateStr && /^\d{4}-\d{2}-\d{2}/.test(firstMatch.dateStr)
        ? firstMatch.dateStr.slice(0, 10)
        : (c.updatedAt || new Date().toISOString()).slice(0, 10);
    list.push({
      id: `ext_comp_${c.id}`,
      title: c.name,
      kind: 'Competencia',
      dateISO,
      venue: firstMatch?.stadium || c.organizer || 'Sede por definir',
      categoryName: c.category || 'General',
      discipline: c.discipline || 'Multi-deporte',
      status: c.status,
      sourceModule: 'Competencias',
    });
  });

  // 2. Partidos / Events from moduleItems
  moduleItems
    .filter(
      (m) =>
        !m.deleted &&
        m.institutionId === institutionId &&
        (m.moduleId === 'partidos' || m.moduleId === 'eventos' || m.moduleId === 'competencias')
    )
    .forEach((m) => {
      const dateMatch = (m.dateStr || '').match(/\d{4}-\d{2}-\d{2}/);
      list.push({
        id: `ext_mod_${m.id}`,
        title: m.title,
        kind: m.moduleId === 'partidos' ? 'Partido' : m.moduleId === 'competencias' ? 'Competencia' : 'Evento',
        dateISO: dateMatch ? dateMatch[0] : new Date().toISOString().slice(0, 10),
        venue: m.subtitle || 'Club',
        categoryName: m.category || 'General',
        discipline: m.category || 'General',
        status: m.status || 'Programado',
        sourceModule: m.moduleId === 'partidos' ? 'Partidos' : m.moduleId === 'competencias' ? 'Competencias' : 'Eventos',
      });
    });

  return list;
}

export function collectIntegratedDocuments(
  institutionId: string,
  moduleItems: ModuleItem[]
): IntegratedDocumentRef[] {
  return moduleItems
    .filter(
      (m) =>
        !m.deleted &&
        m.institutionId === institutionId &&
        (m.moduleId === 'documentacion' || m.moduleId === 'informes')
    )
    .map((m) => ({
      id: m.id,
      title: m.title,
      subtitle: m.subtitle || '',
      category: m.category || 'Institucional',
      dateStr: m.dateStr || '',
      status: m.status || 'Vigente',
    }));
}
