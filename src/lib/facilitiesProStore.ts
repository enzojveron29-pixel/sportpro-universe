import { setCloudLocalItem } from './cloudLocalWrite';
import {
  FacilityAssetRecord,
  FacilityLayoutConfig,
  FacilityMaintenanceProStatus,
  FacilityMaintenanceRecord,
  FacilityProStatus,
  FacilityProStoreState,
  FacilityRecord,
  FacilityReservationRecord,
  FacilitySpaceType,
  getPresetForType,
} from '../types/facilitiesPro';
import {
  FacilityMaintenanceTicket,
  FacilitySpaceRecord,
} from './instalacionesUtils';
import { SportProRole } from '../types/sportpro';
import { toLocalDateISO, addDaysToISO } from './calendarUtils';

export function canEditFacilitiesPro(role?: SportProRole): boolean {
  return (
    role === 'Superadmin' ||
    role === 'Presidente' ||
    role === 'Administrador' ||
    role === 'Dueño de Gimnasio'
  );
}

export function canManageFacilityMaintenance(role?: SportProRole): boolean {
  return (
    canEditFacilitiesPro(role) ||
    role === 'Profesor' ||
    role === 'Entrenador' ||
    role === 'Director Técnico (DT)' ||
    role === 'Preparador Físico' ||
    role === 'Fisioterapeuta'
  );
}

export function parseTimeToMin(hhmm: string): number {
  const [h, m] = (hhmm || '00:00').split(':').map((n) => Number(n) || 0);
  return h * 60 + m;
}

export function computeEndTime(startTime: string, durationMin: number): string {
  const total = parseTimeToMin(startTime) + Math.max(15, durationMin);
  const hh = Math.floor(total / 60) % 24;
  const mm = total % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/**
 * Keeps 2D top-down coordinates (top-left in meters inside [0..worldWidthM, 0..worldDepthM])
 * mathematically synchronized with 3D world-centered coordinates (center X, Z in meters).
 */
export function syncLocation3DFrom2D(
  fac: FacilityRecord,
  layout: Pick<FacilityLayoutConfig, 'worldWidthM' | 'worldDepthM'>
): FacilityRecord {
  const halfW = layout.worldWidthM / 2;
  const halfD = layout.worldDepthM / 2;
  const centerX = fac.location2D.x + fac.location2D.width / 2 - halfW;
  const centerZ = fac.location2D.y + fac.location2D.height / 2 - halfD;
  const rotY = -((fac.location2D.rotation || 0) * Math.PI) / 180;
  return {
    ...fac,
    dimensions: {
      lengthM: Number(fac.location2D.width.toFixed(1)),
      widthM: Number(fac.location2D.height.toFixed(1)),
      heightM: fac.dimensions.heightM,
    },
    location3D: {
      ...fac.location3D,
      x: Number(centerX.toFixed(2)),
      z: Number(centerZ.toFixed(2)),
      rotY: Number(rotY.toFixed(4)),
    },
  };
}

export function syncLocation2DFrom3D(
  fac: FacilityRecord,
  layout: Pick<FacilityLayoutConfig, 'worldWidthM' | 'worldDepthM'>
): FacilityRecord {
  const halfW = layout.worldWidthM / 2;
  const halfD = layout.worldDepthM / 2;
  const x = fac.location3D.x + halfW - fac.location2D.width / 2;
  const y = fac.location3D.z + halfD - fac.location2D.height / 2;
  const rotation = -Math.round((fac.location3D.rotY * 180) / Math.PI);
  return {
    ...fac,
    location2D: {
      ...fac.location2D,
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
      rotation,
    },
  };
}

export interface ReservationValidationResult {
  ok: boolean;
  reason?: string;
  conflictReservation?: FacilityReservationRecord;
}

export function validateFacilityReservation(params: {
  facility: FacilityRecord | undefined;
  existingReservations: FacilityReservationRecord[];
  date: string;
  startTime: string;
  endTime: string;
  ignoreReservationId?: string;
}): ReservationValidationResult {
  const { facility, existingReservations, date, startTime, endTime, ignoreReservationId } = params;
  if (!facility) {
    return { ok: false, reason: 'La instalación seleccionada no existe.' };
  }
  if (!facility.configuration.allowReservations) {
    return { ok: false, reason: `${facility.name} no admite reservas individuales en esta configuración.` };
  }
  if (facility.status === 'Fuera de servicio') {
    return {
      ok: false,
      reason: `${facility.name} está Fuera de servicio por mantenimiento o cierre técnico. No se pueden crear reservas.`,
    };
  }
  if (facility.status === 'Mantenimiento') {
    return {
      ok: false,
      reason: `${facility.name} se encuentra en Mantenimiento activo. Finalice la orden técnica antes de reservar.`,
    };
  }

  const startMin = parseTimeToMin(startTime);
  const endMin = parseTimeToMin(endTime);
  if (endMin <= startMin) {
    return { ok: false, reason: 'La hora de finalización debe ser posterior a la hora de inicio.' };
  }

  const conflict = existingReservations.find((r) => {
    if (r.id === ignoreReservationId) return false;
    if (r.facilityId !== facility.id) return false;
    if (r.date !== date) return false;
    if (r.status === 'Cancelada' || r.status === 'Finalizada') return false;
    const rStart = parseTimeToMin(r.startTime);
    const rEnd = parseTimeToMin(r.endTime);
    return startMin < rEnd && endMin > rStart;
  });

  if (conflict) {
    return {
      ok: false,
      reason: `Conflicto de horario: ya existe la reserva "${conflict.activityTitle}" de ${conflict.startTime} a ${conflict.endTime}.`,
      conflictReservation: conflict,
    };
  }

  return { ok: true };
}

export function deriveFacilityStatusFromMaintenance(
  currentStatus: FacilityProStatus,
  maintenanceStatus: FacilityMaintenanceProStatus,
  otherOpenMaintenance: FacilityMaintenanceRecord[]
): FacilityProStatus {
  if (maintenanceStatus === 'Fuera de servicio') return 'Fuera de servicio';
  if (maintenanceStatus === 'En mantenimiento') return 'Mantenimiento';

  const hasSevereOther = otherOpenMaintenance.some((m) => m.status === 'Fuera de servicio');
  if (hasSevereOther) return 'Fuera de servicio';

  const hasMaintOther = otherOpenMaintenance.some((m) => m.status === 'En mantenimiento');
  if (hasMaintOther) return 'Mantenimiento';

  if (currentStatus === 'Mantenimiento' || currentStatus === 'Fuera de servicio') {
    return 'Disponible';
  }
  return currentStatus;
}

export function createFacilityFromPreset(params: {
  institutionId: string;
  type: FacilitySpaceType;
  name?: string;
  x?: number;
  y?: number;
  sector?: string;
  floor?: string;
  responsible?: string;
  layout: Pick<FacilityLayoutConfig, 'worldWidthM' | 'worldDepthM'>;
  existingCount: number;
}): FacilityRecord {
  const preset = getPresetForType(params.type);
  const id = `fac_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const code = `ESP-${String(params.existingCount + 1).padStart(2, '0')}`;
  const x = params.x ?? Math.max(8, params.layout.worldWidthM / 2 - preset.defaultWidthM / 2);
  const y = params.y ?? Math.max(8, params.layout.worldDepthM / 2 - preset.defaultHeightM / 2);

  const doors = preset.walkableInterior
    ? [
        {
          id: `door_${id}_1`,
          label: 'Acceso Principal',
          wall: 'south' as const,
          offsetRatio: 0.5,
          widthM: 2.6,
          heightM: 2.8,
          isOpen: false,
        },
      ]
    : [];

  const base: FacilityRecord = {
    id,
    institutionId: params.institutionId,
    code,
    name: params.name?.trim() || `${preset.label} #${params.existingCount + 1}`,
    type: params.type,
    discipline: preset.discipline,
    description: preset.description,
    dimensions: {
      lengthM: preset.defaultWidthM,
      widthM: preset.defaultHeightM,
      heightM: preset.wallHeightM,
    },
    surface: preset.surface,
    capacity: preset.capacity,
    occupied: 0,
    status: 'Disponible',
    lighting: preset.lighting,
    openingHours: '07:00 - 23:00',
    responsible: params.responsible || 'Coordinación Sede',
    hourlyRate: preset.isOutdoor ? 28000 : 18000,
    equipment: [...preset.equipment],
    location2D: {
      x,
      y,
      width: preset.defaultWidthM,
      height: preset.defaultHeightM,
      rotation: 0,
      sector: params.sector || 'Sector Central',
      floor: params.floor || 'Planta Baja',
      color: preset.color,
    },
    location3D: { x: 0, y: 0, z: 0, rotY: 0, scale: 1 },
    model3D: {
      preset: params.type,
      walkableInterior: preset.walkableInterior,
      hasRoof: preset.hasRoof,
      wallColor: '#1e2430',
      accentColor: '#C83246',
      doors,
    },
    configuration: {
      minAdvanceHours: 2,
      maxAdvanceDays: 30,
      slotDurationMin: 60,
      feeAmount: preset.isOutdoor ? 28000 : 18000,
      cancellationHours: 6,
      priorityRole: 'Socio / Plantel Activo',
      allowReservations: params.type !== 'estacionamiento' && params.type !== 'acceso_pasillo',
      isOutdoor: preset.isOutdoor,
    },
  };

  return syncLocation3DFrom2D(base, params.layout);
}

function makeSeedFacility(
  layout: Pick<FacilityLayoutConfig, 'worldWidthM' | 'worldDepthM'>,
  institutionId: string,
  opts: {
    id: string;
    code: string;
    name: string;
    type: FacilitySpaceType;
    x: number;
    y: number;
    width?: number;
    height?: number;
    rotation?: number;
    sector: string;
    floor?: string;
    status: FacilityProStatus;
    occupied: number;
    capacity?: number;
    responsible: string;
    hourlyRate?: number;
    lighting?: string;
    surface?: string;
    color?: string;
    doors?: FacilityRecord['model3D']['doors'];
  }
): FacilityRecord {
  const preset = getPresetForType(opts.type);
  const w = opts.width ?? preset.defaultWidthM;
  const h = opts.height ?? preset.defaultHeightM;
  const base: FacilityRecord = {
    id: opts.id,
    institutionId,
    code: opts.code,
    name: opts.name,
    type: opts.type,
    discipline: preset.discipline,
    description: preset.description,
    dimensions: {
      lengthM: w,
      widthM: h,
      heightM: preset.wallHeightM,
    },
    surface: opts.surface ?? preset.surface,
    capacity: opts.capacity ?? preset.capacity,
    occupied: opts.occupied,
    status: opts.status,
    lighting: opts.lighting ?? preset.lighting,
    openingHours: '07:00 - 23:00',
    responsible: opts.responsible,
    hourlyRate: opts.hourlyRate ?? (preset.isOutdoor ? 32000 : 15000),
    equipment: [...preset.equipment],
    location2D: {
      x: opts.x,
      y: opts.y,
      width: w,
      height: h,
      rotation: opts.rotation ?? 0,
      sector: opts.sector,
      floor: opts.floor ?? 'Planta Baja',
      color: opts.color ?? preset.color,
    },
    location3D: { x: 0, y: 0, z: 0, rotY: 0, scale: 1 },
    model3D: {
      preset: opts.type,
      walkableInterior: preset.walkableInterior,
      hasRoof: preset.hasRoof,
      wallColor: '#1a202c',
      accentColor: '#C83246',
      doors:
        opts.doors ??
        (preset.walkableInterior
          ? [
              {
                id: `door_${opts.id}_main`,
                label: 'Acceso Principal',
                wall: 'south',
                offsetRatio: 0.5,
                widthM: 3.0,
                heightM: 2.9,
              },
            ]
          : []),
    },
    configuration: {
      minAdvanceHours: 2,
      maxAdvanceDays: 30,
      slotDurationMin: 60,
      feeAmount: opts.hourlyRate ?? (preset.isOutdoor ? 32000 : 15000),
      cancellationHours: 4,
      priorityRole: 'Socio / Deportista Activo',
      allowReservations:
        opts.type !== 'estacionamiento' &&
        opts.type !== 'acceso_pasillo' &&
        opts.type !== 'tribunas',
      isOutdoor: preset.isOutdoor,
    },
  };
  return syncLocation3DFrom2D(base, layout);
}

export function buildSeedFacilityProStore(
  institutionId: string,
  _institutionName?: string,
  defaultResponsible?: string
): FacilityProStoreState {
  const todayISO = toLocalDateISO(new Date());
  const tomorrowISO = addDaysToISO(todayISO, 1);
  const yesterdayISO = addDaysToISO(todayISO, -1);
  const isGym = institutionId.includes('gym');
  const isAcademy = institutionId.includes('academia');
  const leadName = defaultResponsible || 'Federico Navarro';

  if (isGym) {
    const layout: FacilityLayoutConfig = {
      id: `layout_${institutionId}`,
      institutionId,
      worldWidthM: 160,
      worldDepthM: 115,
      floors: ['Planta Baja', 'Nivel Entrepiso'],
      sectors: ['Acceso & Parking', 'Zona Smart Gym', 'Campo Turf', 'Sector Acuático'],
      paths: [
        { id: 'p_1', label: 'Paseo Central SportPro', x: 16, y: 54, width: 128, height: 10, kind: 'plaza', color: '#334155' },
        { id: 'p_2', label: 'Acceso Principal', x: 74, y: 64, width: 12, height: 42, kind: 'walkway', color: '#475569' },
      ],
      greenZones: [
        { id: 'gz_1', label: 'Jardín Frontal', x: 10, y: 8, width: 140, height: 100, kind: 'grass' },
      ],
      perimeterFence: true,
      environment3D: {
        timeOfDay: 'day',
        quality: 'auto',
        spawnPoint: { x: 0, y: 0, z: 10 },
      },
      version: 1,
      updatedAt: new Date().toISOString(),
    };

    const facilities: FacilityRecord[] = [
      makeSeedFacility(layout, institutionId, {
        id: 'fac_gym_main',
        code: 'ESP-01',
        name: 'Arena Smart Gym & Musculación',
        type: 'gimnasio',
        x: 24,
        y: 16,
        width: 44,
        height: 30,
        sector: 'Zona Smart Gym',
        status: 'Ocupado',
        occupied: 28,
        capacity: 45,
        responsible: 'Lucía Fernández',
        hourlyRate: 0,
        doors: [
          { id: 'd_gym_s', label: 'Portón Vidriado Paseo', wall: 'south', offsetRatio: 0.5, widthM: 3.4, heightM: 3.0 },
          { id: 'd_gym_e', label: 'Conexión Vestuarios', wall: 'east', offsetRatio: 0.5, widthM: 2.4, heightM: 2.7 },
        ],
      }),
      makeSeedFacility(layout, institutionId, {
        id: 'fac_gym_vest',
        code: 'ESP-02',
        name: 'Vestuarios Premium & Lockers',
        type: 'vestuarios',
        x: 72,
        y: 18,
        width: 24,
        height: 22,
        sector: 'Zona Smart Gym',
        status: 'Disponible',
        occupied: 8,
        capacity: 32,
        responsible: leadName,
        hourlyRate: 0,
      }),
      makeSeedFacility(layout, institutionId, {
        id: 'fac_gym_pool',
        code: 'ESP-03',
        name: 'Piscina Climatizada 25m',
        type: 'piscina_semi',
        x: 102,
        y: 16,
        width: 38,
        height: 28,
        sector: 'Sector Acuático',
        status: 'Reservado',
        occupied: 14,
        capacity: 30,
        responsible: 'Martín Benítez',
        hourlyRate: 24000,
      }),
      makeSeedFacility(layout, institutionId, {
        id: 'fac_gym_turf',
        code: 'ESP-04',
        name: 'Campo Turf Funcional & Fútbol 5',
        type: 'futbol_5',
        x: 18,
        y: 68,
        width: 44,
        height: 26,
        sector: 'Campo Turf',
        status: 'Disponible',
        occupied: 6,
        capacity: 14,
        responsible: 'PF Nicolás Herrera',
        hourlyRate: 26000,
      }),
      makeSeedFacility(layout, institutionId, {
        id: 'fac_gym_rec',
        code: 'ESP-05',
        name: 'Recepción & Control QR',
        type: 'recepcion',
        x: 68,
        y: 68,
        width: 24,
        height: 18,
        sector: 'Acceso & Parking',
        status: 'Disponible',
        occupied: 4,
        capacity: 20,
        responsible: leadName,
        hourlyRate: 0,
        doors: [
          { id: 'd_rec_n', label: 'Salida al Paseo', wall: 'north', offsetRatio: 0.5, widthM: 3.0, heightM: 2.8 },
          { id: 'd_rec_s', label: 'Ingreso Exterior', wall: 'south', offsetRatio: 0.5, widthM: 3.0, heightM: 2.8 },
        ],
      }),
      makeSeedFacility(layout, institutionId, {
        id: 'fac_gym_cons',
        code: 'ESP-06',
        name: 'Consultorio Kinesiología & Biomecánica',
        type: 'consultorio',
        x: 98,
        y: 68,
        width: 22,
        height: 18,
        sector: 'Zona Smart Gym',
        status: 'Disponible',
        occupied: 2,
        capacity: 6,
        responsible: 'Lic. Paula Giménez',
        hourlyRate: 14500,
      }),
      makeSeedFacility(layout, institutionId, {
        id: 'fac_gym_park',
        code: 'ESP-07',
        name: 'Estacionamiento Socios',
        type: 'estacionamiento',
        x: 100,
        y: 90,
        width: 48,
        height: 20,
        sector: 'Acceso & Parking',
        status: 'Disponible',
        occupied: 18,
        capacity: 44,
        responsible: 'Seguridad Sede',
        hourlyRate: 0,
      }),
    ];

    return {
      facilities,
      assets: buildSeedAssets(institutionId, facilities, layout),
      reservations: buildSeedReservations(institutionId, facilities, todayISO, tomorrowISO),
      maintenance: buildSeedMaintenance(institutionId, facilities, todayISO, yesterdayISO),
      layout,
    };
  }

  if (isAcademy) {
    const layout: FacilityLayoutConfig = {
      id: `layout_${institutionId}`,
      institutionId,
      worldWidthM: 185,
      worldDepthM: 130,
      floors: ['Planta Baja', 'Piso 1'],
      sectors: ['Sector Canchas', 'Pabellón Central', 'Salud & Video', 'Estacionamiento'],
      paths: [
        { id: 'pa_1', label: 'Avenida Central Academia', x: 18, y: 60, width: 148, height: 11, kind: 'plaza', color: '#334155' },
        { id: 'pa_2', label: 'Sendero Norte', x: 88, y: 12, width: 10, height: 104, kind: 'walkway', color: '#475569' },
      ],
      greenZones: [
        { id: 'gza_1', label: 'Campus Verde', x: 8, y: 8, width: 170, height: 114, kind: 'grass' },
      ],
      perimeterFence: true,
      environment3D: {
        timeOfDay: 'day',
        quality: 'auto',
        spawnPoint: { x: 0, y: 0, z: 4 },
      },
      version: 1,
      updatedAt: new Date().toISOString(),
    };

    const facilities: FacilityRecord[] = [
      makeSeedFacility(layout, institutionId, {
        id: 'fac_ac_f7',
        code: 'ESP-01',
        name: 'Cancha Fútbol 7 Formativa',
        type: 'futbol_7',
        x: 16,
        y: 16,
        width: 58,
        height: 36,
        sector: 'Sector Canchas',
        status: 'Disponible',
        occupied: 8,
        capacity: 18,
        responsible: leadName,
        hourlyRate: 24000,
      }),
      makeSeedFacility(layout, institutionId, {
        id: 'fac_ac_voley',
        code: 'ESP-02',
        name: 'Pabellón Vóley & Básquet',
        type: 'basquet',
        x: 102,
        y: 16,
        width: 38,
        height: 28,
        sector: 'Pabellón Central',
        status: 'Ocupado',
        occupied: 18,
        capacity: 24,
        responsible: 'Coach Sofía Quiroga',
        hourlyRate: 28000,
      }),
      makeSeedFacility(layout, institutionId, {
        id: 'fac_ac_gym',
        code: 'ESP-03',
        name: 'Gimnasio Alto Rendimiento',
        type: 'gimnasio',
        x: 20,
        y: 76,
        width: 36,
        height: 26,
        sector: 'Pabellón Central',
        status: 'Disponible',
        occupied: 9,
        capacity: 28,
        responsible: 'PF Ignacio Sosa',
        hourlyRate: 0,
      }),
      makeSeedFacility(layout, institutionId, {
        id: 'fac_ac_vest',
        code: 'ESP-04',
        name: 'Vestuarios & Duchas Academia',
        type: 'vestuarios',
        x: 64,
        y: 76,
        width: 22,
        height: 18,
        sector: 'Pabellón Central',
        status: 'Disponible',
        occupied: 5,
        capacity: 24,
        responsible: leadName,
        hourlyRate: 0,
      }),
      makeSeedFacility(layout, institutionId, {
        id: 'fac_ac_video',
        code: 'ESP-05',
        name: 'Sala Videoanálisis & Reuniones',
        type: 'sala_reuniones',
        x: 102,
        y: 76,
        width: 24,
        height: 16,
        sector: 'Salud & Video',
        status: 'Reservado',
        occupied: 10,
        capacity: 18,
        responsible: 'Analista Marcos Vera',
        hourlyRate: 9500,
      }),
      makeSeedFacility(layout, institutionId, {
        id: 'fac_ac_park',
        code: 'ESP-06',
        name: 'Estacionamiento Principal',
        type: 'estacionamiento',
        x: 132,
        y: 76,
        width: 42,
        height: 26,
        sector: 'Estacionamiento',
        status: 'Disponible',
        occupied: 12,
        capacity: 40,
        responsible: 'Seguridad',
        hourlyRate: 0,
      }),
    ];

    return {
      facilities,
      assets: buildSeedAssets(institutionId, facilities, layout),
      reservations: buildSeedReservations(institutionId, facilities, todayISO, tomorrowISO),
      maintenance: buildSeedMaintenance(institutionId, facilities, todayISO, yesterdayISO),
      layout,
    };
  }

  // Full SportPro Flagship Complex (Club Atlético Vanguardia / General Club)
  // Designed to mirror the aerial complex & 3D SportPro courtyard aesthetic
  const layout: FacilityLayoutConfig = {
    id: `layout_${institutionId}`,
    institutionId,
    worldWidthM: 250,
    worldDepthM: 170,
    floors: ['Planta Baja', 'Nivel Tribuna / Piso 1'],
    sectors: [
      'Sector Fútbol Norte',
      'Bulevar Central & Edificios',
      'Complejo Acuático',
      'Sector Polideportivo Sur',
      'Estacionamientos & Accesos',
    ],
    paths: [
      { id: 'pc_promenade', label: 'Paseo Peatonal Central SportPro', x: 38, y: 66, width: 174, height: 11, kind: 'plaza', color: '#3b4252' },
      { id: 'pc_plaza_gym', label: 'Explanada Gimnasio & Recepción', x: 86, y: 76, width: 52, height: 32, kind: 'plaza', color: '#475569' },
      { id: 'pc_avenue_s', label: 'Avenida Acceso Sur', x: 12, y: 150, width: 226, height: 10, kind: 'road', color: '#1f2937' },
      { id: 'pc_path_w', label: 'Sendero Acceso Oeste', x: 36, y: 14, width: 8, height: 138, kind: 'walkway', color: '#475569' },
      { id: 'pc_path_e', label: 'Sendero Acceso Este', x: 206, y: 14, width: 8, height: 138, kind: 'walkway', color: '#475569' },
    ],
    greenZones: [
      { id: 'gzc_main', label: 'Parque Deportivo Campus', x: 4, y: 4, width: 242, height: 162, kind: 'grass' },
    ],
    perimeterFence: true,
    environment3D: {
      timeOfDay: 'day',
      quality: 'auto',
      spawnPoint: { x: -44, y: 0, z: -12.5 }, // Stands right on the central promenade facing Gym, Recepción & Pitches!
    },
    version: 1,
    updatedAt: new Date().toISOString(),
  };

  const facilities: FacilityRecord[] = [
    // Row North: Football pitches & Arena
    makeSeedFacility(layout, institutionId, {
      id: 'fac_f7_1',
      code: 'ESP-01',
      name: 'Cancha de Fútbol 7',
      type: 'futbol_7',
      x: 46,
      y: 16,
      width: 56,
      height: 36,
      sector: 'Sector Fútbol Norte',
      status: 'Disponible',
      occupied: 0,
      capacity: 16,
      responsible: 'DT Carlos Méndez',
      hourlyRate: 34000,
    }),
    makeSeedFacility(layout, institutionId, {
      id: 'fac_f5_1',
      code: 'ESP-02',
      name: 'Cancha Fútbol 5 Arena',
      type: 'futbol_5',
      x: 106,
      y: 16,
      width: 36,
      height: 22,
      sector: 'Sector Fútbol Norte',
      status: 'Ocupado',
      occupied: 10,
      capacity: 12,
      responsible: 'Prof. Martín Ruiz',
      hourlyRate: 24000,
    }),
    makeSeedFacility(layout, institutionId, {
      id: 'fac_f11_main',
      code: 'ESP-03',
      name: 'Estadio Principal Fútbol 11',
      type: 'futbol_11',
      x: 146,
      y: 14,
      width: 58,
      height: 44, // Scaled slightly compact to fit 250m campus gracefully while preserving 105x68 feel
      sector: 'Sector Fútbol Norte',
      status: 'Reservado',
      occupied: 22,
      capacity: 26,
      responsible: leadName,
      hourlyRate: 62000,
      surface: 'Césped natural híbrido FIFA Quality',
    }),
    makeSeedFacility(layout, institutionId, {
      id: 'fac_tribuna_e',
      code: 'ESP-04',
      name: 'Tribuna Oficial Estadio',
      type: 'tribunas',
      x: 152,
      y: 59,
      width: 46,
      height: 7,
      sector: 'Sector Fútbol Norte',
      status: 'Disponible',
      occupied: 64,
      capacity: 420,
      responsible: 'Operaciones Estadio',
      hourlyRate: 0,
    }),

    // Middle Row: Walkable Buildings + Aquatics
    makeSeedFacility(layout, institutionId, {
      id: 'fac_vestuarios',
      code: 'ESP-05',
      name: 'Vestuarios & Duchas Central',
      type: 'vestuarios',
      x: 48,
      y: 80,
      width: 24,
      height: 18,
      sector: 'Bulevar Central & Edificios',
      status: 'Disponible',
      occupied: 9,
      capacity: 36,
      responsible: 'Maestranza Sede',
      hourlyRate: 0,
      doors: [
        { id: 'd_ves_n', label: 'Acceso Paseo', wall: 'north', offsetRatio: 0.5, widthM: 2.8, heightM: 2.8 },
        { id: 'd_ves_e', label: 'Pasillo al Gimnasio', wall: 'east', offsetRatio: 0.5, widthM: 2.4, heightM: 2.7 },
      ],
    }),
    makeSeedFacility(layout, institutionId, {
      id: 'fac_gimnasio',
      code: 'ESP-06',
      name: 'Gimnasio & Smart Gym SportPro',
      type: 'gimnasio',
      x: 82,
      y: 78,
      width: 38,
      height: 24,
      sector: 'Bulevar Central & Edificios',
      status: 'Ocupado',
      occupied: 31,
      capacity: 45,
      responsible: 'Lucía Fernández',
      hourlyRate: 0,
      doors: [
        { id: 'd_gym_n', label: 'Entrada Principal Vidriada', wall: 'north', offsetRatio: 0.5, widthM: 4.0, heightM: 3.1 },
        { id: 'd_gym_s', label: 'Salida Patio Sur', wall: 'south', offsetRatio: 0.5, widthM: 3.0, heightM: 2.9 },
      ],
    }),
    makeSeedFacility(layout, institutionId, {
      id: 'fac_recepcion',
      code: 'ESP-07',
      name: 'Recepción & Oficinas Club',
      type: 'recepcion',
      x: 124,
      y: 78,
      width: 22,
      height: 18,
      sector: 'Bulevar Central & Edificios',
      status: 'Disponible',
      occupied: 5,
      capacity: 25,
      responsible: 'Secretaría General',
      hourlyRate: 0,
      doors: [
        { id: 'd_rec_n', label: 'Ingreso Socios', wall: 'north', offsetRatio: 0.5, widthM: 3.2, heightM: 2.9 },
      ],
    }),
    makeSeedFacility(layout, institutionId, {
      id: 'fac_consultorio',
      code: 'ESP-08',
      name: 'Consultorio Kinesiología & Médico',
      type: 'consultorio',
      x: 124,
      y: 98,
      width: 22,
      height: 14,
      sector: 'Bulevar Central & Edificios',
      status: 'Disponible',
      occupied: 3,
      capacity: 8,
      responsible: 'Lic. Paula Giménez',
      hourlyRate: 14000,
      doors: [
        { id: 'd_con_w', label: 'Ingreso Clínico', wall: 'west', offsetRatio: 0.5, widthM: 2.2, heightM: 2.6 },
      ],
    }),
    makeSeedFacility(layout, institutionId, {
      id: 'fac_piscina_olimpica',
      code: 'ESP-09',
      name: 'Piscina Olímpica 50m',
      type: 'piscina_olimpica',
      x: 152,
      y: 80,
      width: 48,
      height: 26,
      sector: 'Complejo Acuático',
      status: 'Disponible',
      occupied: 16,
      capacity: 48,
      responsible: 'Martín Benítez',
      hourlyRate: 42000,
    }),

    // South Row: Multi-discipline Courts (Baseball/Softball, Basketball Indoor, Hockey, Volleyball, Recreation)
    makeSeedFacility(layout, institutionId, {
      id: 'fac_softbol',
      code: 'ESP-10',
      name: 'Diamante Sóftbol & Béisbol',
      type: 'softbol',
      x: 48,
      y: 112,
      width: 40,
      height: 36,
      sector: 'Sector Polideportivo Sur',
      status: 'Disponible',
      occupied: 0,
      capacity: 24,
      responsible: 'Coach Diego Ramos',
      hourlyRate: 28000,
    }),
    makeSeedFacility(layout, institutionId, {
      id: 'fac_basquet',
      code: 'ESP-11',
      name: 'Microestadio Básquet & Futsal',
      type: 'basquet',
      x: 94,
      y: 114,
      width: 38,
      height: 28,
      sector: 'Sector Polideportivo Sur',
      status: 'Mantenimiento',
      occupied: 0,
      capacity: 24,
      responsible: 'Carlos Domínguez',
      hourlyRate: 44000,
      doors: [
        { id: 'd_bas_n', label: 'Acceso Pabellón', wall: 'north', offsetRatio: 0.5, widthM: 3.4, heightM: 3.0 },
      ],
    }),
    makeSeedFacility(layout, institutionId, {
      id: 'fac_hockey',
      code: 'ESP-12',
      name: 'Cancha Hockey Azul FIH',
      type: 'hockey',
      x: 138,
      y: 114,
      width: 46,
      height: 30,
      sector: 'Sector Polideportivo Sur',
      status: 'Disponible',
      occupied: 12,
      capacity: 26,
      responsible: 'Prof. Julieta Ortiz',
      hourlyRate: 38000,
    }),
    makeSeedFacility(layout, institutionId, {
      id: 'fac_voley',
      code: 'ESP-13',
      name: 'Cancha Vóley Olímpica',
      type: 'voley',
      x: 188,
      y: 114,
      width: 24,
      height: 16,
      sector: 'Sector Polideportivo Sur',
      status: 'Disponible',
      occupied: 6,
      capacity: 18,
      responsible: 'Coach Sofía Quiroga',
      hourlyRate: 22000,
      doors: [
        { id: 'd_vol_n', label: 'Ingreso Vóley', wall: 'north', offsetRatio: 0.5, widthM: 2.6, heightM: 2.8 },
      ],
    }),
    makeSeedFacility(layout, institutionId, {
      id: 'fac_recreativo',
      code: 'ESP-14',
      name: 'Área Recreativa & Quincho',
      type: 'recreativo',
      x: 188,
      y: 133,
      width: 24,
      height: 15,
      sector: 'Bulevar Central & Edificios',
      status: 'Disponible',
      occupied: 14,
      capacity: 40,
      responsible: 'Eventos Club',
      hourlyRate: 16000,
    }),

    // West & East Parking
    makeSeedFacility(layout, institutionId, {
      id: 'fac_park_w',
      code: 'ESP-15',
      name: 'Estacionamiento Oeste',
      type: 'estacionamiento',
      x: 10,
      y: 16,
      width: 24,
      height: 124,
      sector: 'Estacionamientos & Accesos',
      status: 'Disponible',
      occupied: 28,
      capacity: 65,
      responsible: 'Control Accesos',
      hourlyRate: 0,
    }),
    makeSeedFacility(layout, institutionId, {
      id: 'fac_park_e',
      code: 'ESP-16',
      name: 'Estacionamiento Este',
      type: 'estacionamiento',
      x: 216,
      y: 16,
      width: 24,
      height: 124,
      sector: 'Estacionamientos & Accesos',
      status: 'Disponible',
      occupied: 19,
      capacity: 60,
      responsible: 'Control Accesos',
      hourlyRate: 0,
    }),
  ];

  return {
    facilities,
    assets: buildSeedAssets(institutionId, facilities, layout),
    reservations: buildSeedReservations(institutionId, facilities, todayISO, tomorrowISO),
    maintenance: buildSeedMaintenance(institutionId, facilities, todayISO, yesterdayISO),
    layout,
  };
}

function buildSeedAssets(
  institutionId: string,
  facilities: FacilityRecord[],
  layout: FacilityLayoutConfig
): FacilityAssetRecord[] {
  const assets: FacilityAssetRecord[] = [];
  const halfW = layout.worldWidthM / 2;
  const halfD = layout.worldDepthM / 2;

  // Perimeter palms & trees along avenues and central boulevard
  const treeCoords: Array<[number, number, 'palmera' | 'arbol']> = [
    [42, 62, 'palmera'],
    [64, 62, 'palmera'],
    [92, 62, 'palmera'],
    [118, 62, 'palmera'],
    [144, 62, 'palmera'],
    [172, 62, 'palmera'],
    [198, 62, 'palmera'],
    [42, 108, 'arbol'],
    [76, 108, 'arbol'],
    [152, 109, 'palmera'],
    [178, 109, 'palmera'],
    [202, 106, 'arbol'],
    [16, 146, 'arbol'],
    [232, 146, 'arbol'],
    [104, 58, 'arbol'],
    [126, 58, 'arbol'],
  ];

  treeCoords.forEach(([x2d, z2d, kind], idx) => {
    assets.push({
      id: `ast_tree_${idx}`,
      facilityId: facilities[0]?.id || 'campus',
      institutionId,
      assetType: kind,
      label: kind === 'palmera' ? `Palmera Paseo #${idx + 1}` : `Árbol Campus #${idx + 1}`,
      position: { x: x2d - halfW, y: 0, z: z2d - halfD },
      rotation: { x: 0, y: (idx * 0.7) % (Math.PI * 2), z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    });
  });

  // Floodlights around outdoor pitches
  facilities.forEach((fac) => {
    if (
      fac.type === 'futbol_11' ||
      fac.type === 'futbol_7' ||
      fac.type === 'hockey' ||
      fac.type === 'piscina_olimpica'
    ) {
      const cx = fac.location3D.x;
      const cz = fac.location3D.z;
      const hw = fac.location2D.width / 2 + 1.5;
      const hd = fac.location2D.height / 2 + 1.5;
      [
        [-hw, -hd],
        [hw, -hd],
        [-hw, hd],
        [hw, hd],
      ].forEach(([dx, dz], cornerIdx) => {
        assets.push({
          id: `ast_light_${fac.id}_${cornerIdx}`,
          facilityId: fac.id,
          institutionId,
          assetType: 'torre_luz',
          label: `Torre LED ${fac.code}`,
          position: { x: cx + dx, y: 0, z: cz + dz },
          rotation: { x: 0, y: Math.atan2(-dx, -dz), z: 0 },
          scale: { x: 1, y: 1, z: 1 },
        });
      });
    }
  });

  // SportPro flagship facade sign above Gym/Reception
  const gym = facilities.find((f) => f.type === 'gimnasio');
  if (gym) {
    assets.push({
      id: `ast_sign_sportpro`,
      facilityId: gym.id,
      institutionId,
      assetType: 'cartel_sportpro',
      label: 'Cartel Neón SPORTPRO',
      position: {
        x: gym.location3D.x,
        y: gym.dimensions.heightM + 0.45,
        z: gym.location3D.z - gym.location2D.height / 2 - 0.55,
      },
      rotation: { x: 0, y: Math.PI, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    });
  }

  return assets;
}

function buildSeedReservations(
  _institutionId: string,
  _facilities: FacilityRecord[],
  _todayISO: string,
  _tomorrowISO: string
): FacilityReservationRecord[] {
  return [];
}

function buildSeedMaintenance(
  _institutionId: string,
  _facilities: FacilityRecord[],
  _todayISO: string,
  _yesterdayISO: string
): FacilityMaintenanceRecord[] {
  return [];
}

export function toLegacyFacilitySpaces(
  facilities: FacilityRecord[],
  reservations: FacilityReservationRecord[]
): FacilitySpaceRecord[] {
  const statusMap: Record<FacilityProStatus, FacilitySpaceRecord['status']> = {
    Disponible: 'Operativa',
    Ocupado: 'Operativa',
    Reservado: 'Reservada',
    Mantenimiento: 'Mantenimiento',
    'Fuera de servicio': 'Clausurada',
  };

  return facilities.map((f) => {
    const nextRes = reservations.find(
      (r) => r.facilityId === f.id && (r.status === 'Confirmada' || r.status === 'En curso')
    );
    return {
      id: f.id,
      code: f.code,
      name: f.name,
      venue: f.location2D.sector,
      type: f.configuration.isOutdoor
        ? 'Campo / Cancha'
        : f.discipline === 'Natación'
        ? 'Acuático'
        : f.type === 'consultorio'
        ? 'Recuperación / Médico'
        : 'Sala Indoor',
      capacity: f.capacity,
      occupied: f.occupied,
      status: statusMap[f.status] || 'Operativa',
      surface: f.surface,
      manager: f.responsible,
      hourlyRate: f.hourlyRate,
      nextSlot: nextRes ? `${nextRes.startTime} - ${nextRes.activityTitle}` : 'Disponible hoy',
    };
  });
}

export function toLegacyMaintenanceTickets(
  maintenance: FacilityMaintenanceRecord[]
): FacilityMaintenanceTicket[] {
  return maintenance.map((m) => ({
    id: m.id,
    spaceId: m.facilityId,
    spaceName: m.facilityName,
    title: m.description,
    priority:
      m.status === 'Fuera de servicio'
        ? 'Crítica'
        : m.status === 'En mantenimiento'
        ? 'Alta'
        : m.status === 'Requiere revisión'
        ? 'Media'
        : 'Baja',
    status:
      m.status === 'En condiciones'
        ? 'Resuelto'
        : m.status === 'En mantenimiento'
        ? 'En Proceso'
        : 'Pendiente',
    assignedTo: m.responsibleName,
    createdAtISO: m.createdAt.slice(0, 10),
    dueDateISO: m.scheduledDate,
  }));
}

export function syncReservationToTurnosStorage(
  institutionId: string,
  reservation: FacilityReservationRecord,
  facility?: FacilityRecord
): void {
  try {
    const key = `sportpro_bookings_v2_${institutionId}`;
    const raw = localStorage.getItem(key);
    if (!raw) return;
    const parsed = JSON.parse(raw) as {
      facilities?: Array<Record<string, unknown>>;
      slots?: Array<Record<string, unknown>>;
      rules?: Record<string, unknown>;
    };
    if (!parsed || !Array.isArray(parsed.slots)) return;

    const existingIdx = parsed.slots.findIndex((s) => s.id === reservation.id);
    const zone =
      facility?.type === 'consultorio'
        ? 'Consultorios & Salud'
        : facility?.type === 'gimnasio' || facility?.type === 'musculacion'
        ? 'Salas & Smart Gym'
        : 'Canchas & Campos';

    const newSlot = {
      id: reservation.id,
      facilityId: reservation.facilityId,
      facilityName: reservation.facilityName,
      zone,
      activityTitle: reservation.activityTitle,
      dateISO: reservation.date,
      startTime: reservation.startTime,
      endTime: reservation.endTime,
      coachName: reservation.responsible,
      capacity: facility?.capacity || 20,
      price: reservation.cost || 0,
      status: reservation.status === 'Cancelada' ? 'Pausado' : 'Abierto',
      notes: reservation.observations || 'Reserva sincronizada desde Instalaciones y Espacios PRO',
      attendees: [
        {
          id: `att_${reservation.id}`,
          bookingCode: `PRO-${reservation.id.slice(-4).toUpperCase()}`,
          memberName: reservation.userName,
          memberDocOrPhone: 'Socio SportPro',
          categoryOrPlan: 'Reserva Instalación PRO',
          status: reservation.status === 'Cancelada' ? 'Cancelado' : 'Confirmado',
          paymentStatus: reservation.cost > 0 ? 'Pagado' : 'Incluido en cuota',
          amount: reservation.cost || 0,
          createdAt: reservation.createdAt,
        },
      ],
    };

    if (existingIdx >= 0) {
      parsed.slots[existingIdx] = newSlot;
    } else {
      parsed.slots.unshift(newSlot);
    }
    setCloudLocalItem(key, JSON.stringify(parsed));
  } catch {
    // Non-blocking bridge to Turnos module
  }
}

export function buildEmptyFacilityProStore(institutionId: string): FacilityProStoreState {
  const layout: FacilityLayoutConfig = {
    id: `layout_${institutionId}`,
    institutionId,
    worldWidthM: 160,
    worldDepthM: 115,
    floors: ['Planta Baja'],
    sectors: [],
    paths: [],
    greenZones: [],
    perimeterFence: false,
    environment3D: {
      timeOfDay: 'day',
      quality: 'auto',
      spawnPoint: { x: 0, y: 0, z: 10 },
    },
    version: 1,
    updatedAt: new Date().toISOString(),
  };

  return {
    facilities: [],
    assets: [],
    reservations: [],
    maintenance: [],
    layout,
  };
}

export function loadFacilityProStoreLocal(
  institutionId: string,
  _institutionName?: string,
  _defaultResponsible?: string
): FacilityProStoreState {
  const key = `sportpro_facilities_pro_v1_${institutionId}`;
  const empty = buildEmptyFacilityProStore(institutionId);
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<FacilityProStoreState>;
    if (parsed && Array.isArray(parsed.facilities)) {
      return {
        facilities: parsed.facilities,
        assets: Array.isArray(parsed.assets) ? parsed.assets : [],
        reservations: Array.isArray(parsed.reservations) ? parsed.reservations : [],
        maintenance: Array.isArray(parsed.maintenance) ? parsed.maintenance : [],
        layout: parsed.layout && parsed.layout.worldWidthM ? parsed.layout : empty.layout,
      };
    }
  } catch {
    // Fallback to empty
  }
  return empty;
}

export function saveFacilityProStoreLocal(institutionId: string, state: FacilityProStoreState): void {
  try {
    const key = `sportpro_facilities_pro_v1_${institutionId}`;
    setCloudLocalItem(key, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
