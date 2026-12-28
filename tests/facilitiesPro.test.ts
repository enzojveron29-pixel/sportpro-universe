import assert from 'node:assert/strict';
import {
  buildSeedFacilityProStore,
  canEditFacilitiesPro,
  canManageFacilityMaintenance,
  computeEndTime,
  createFacilityFromPreset,
  deriveFacilityStatusFromMaintenance,
  syncLocation2DFrom3D,
  syncLocation3DFrom2D,
  toLegacyFacilitySpaces,
  toLegacyMaintenanceTickets,
  validateFacilityReservation,
} from '../src/lib/facilitiesProStore';
import { findWalkPathXZ, WallColliderBox } from '../src/lib/facilities3DWorldBuilder';
import { FACILITY_SPORTS_LIBRARY } from '../src/types/facilitiesPro';

function runAllTests() {
  // 1. Multi-institution isolation & tailored seeds (Club, Gym, Academy)
  const clubSeed = buildSeedFacilityProStore('inst_vanguardia', 'Club Vanguardia', 'Carlos DT');
  const gymSeed = buildSeedFacilityProStore('inst_gym_apex', 'Apex Smart Gym', 'Lucía PF');
  const acSeed = buildSeedFacilityProStore('inst_academia_sur', 'Academia Sur', 'Sofía Coach');

  assert.ok(clubSeed.facilities.length >= 12, 'Club flagship should have >=12 facilities');
  assert.ok(gymSeed.facilities.length >= 6 && gymSeed.facilities.length !== clubSeed.facilities.length, 'Gym complex has distinct facility count');
  assert.ok(acSeed.facilities.every((f) => f.institutionId === 'inst_academia_sur'), 'Academy facilities isolated by institutionId');
  assert.ok(clubSeed.facilities.every((f) => f.institutionId === 'inst_vanguardia'), 'Club facilities isolated by institutionId');

  // 2. Sports Library coverage (all 30 space types available)
  assert.ok(FACILITY_SPORTS_LIBRARY.length >= 28, 'Library contains all sports and building types');

  // 3. Create facility from preset & check 2D <-> 3D coordinate synchronization
  const created = createFacilityFromPreset({
    institutionId: 'inst_vanguardia',
    type: 'futbol_9',
    name: 'Cancha Juvenil Norte',
    x: 40,
    y: 25,
    layout: clubSeed.layout,
    existingCount: clubSeed.facilities.length,
  });
  const halfW = clubSeed.layout.worldWidthM / 2;
  const halfD = clubSeed.layout.worldDepthM / 2;
  assert.equal(
    created.location3D.x,
    Number((40 + created.location2D.width / 2 - halfW).toFixed(2)),
    '3D X matches 2D center offset'
  );
  assert.equal(
    created.location3D.z,
    Number((25 + created.location2D.height / 2 - halfD).toFixed(2)),
    '3D Z matches 2D center offset'
  );

  // 4. Move & rotate in 2D -> updates 3D, move in 3D -> updates 2D round-trip
  const moved2D = syncLocation3DFrom2D(
    {
      ...created,
      location2D: { ...created.location2D, x: 75, y: 30, rotation: 30 },
    },
    clubSeed.layout
  );
  assert.ok(Math.abs(moved2D.location3D.rotY + (30 * Math.PI) / 180) < 0.01, 'Rotation synced to 3D radians');

  const moved3D = syncLocation2DFrom3D(
    {
      ...moved2D,
      location3D: { ...moved2D.location3D, x: 12, z: -8 },
    },
    clubSeed.layout
  );
  const reSynced3D = syncLocation3DFrom2D(moved3D, clubSeed.layout);
  assert.equal(reSynced3D.location3D.x, 12);
  assert.equal(reSynced3D.location3D.z, -8);

  // 5. Reservation validation: conflict overlap blocked
  const pitch = clubSeed.facilities[0];
  const existingRes = [
    {
      id: 'r_test_1',
      facilityId: pitch.id,
      facilityName: pitch.name,
      institutionId: pitch.institutionId,
      userId: 'u1',
      userName: 'Matías',
      activityId: 'a1',
      activityTitle: 'Práctica',
      date: '2026-12-20',
      startTime: '18:00',
      endTime: computeEndTime('18:00', 60),
      durationMin: 60,
      status: 'Confirmada' as const,
      responsible: 'DT',
      cost: 10000,
      observations: '',
      createdAt: '2026-12-13T10:00:00Z',
    },
  ];
  const overlapAttempt = validateFacilityReservation({
    facility: { ...pitch, status: 'Disponible' },
    existingReservations: existingRes,
    date: '2026-12-20',
    startTime: '18:30',
    endTime: '19:30',
  });
  assert.equal(overlapAttempt.ok, false, 'Overlapping reservation must be rejected');

  const freeSlotAttempt = validateFacilityReservation({
    facility: { ...pitch, status: 'Disponible' },
    existingReservations: existingRes,
    date: '2026-12-20',
    startTime: '19:00',
    endTime: '20:00',
  });
  assert.equal(freeSlotAttempt.ok, true, 'Adjacent non-overlapping reservation must be allowed');

  // 6. Maintenance & Fuera de servicio blocks bookings and restores on En condiciones
  const blockedMaint = validateFacilityReservation({
    facility: { ...pitch, status: 'Fuera de servicio' },
    existingReservations: [],
    date: '2026-12-20',
    startTime: '10:00',
    endTime: '11:00',
  });
  assert.equal(blockedMaint.ok, false, 'Fuera de servicio blocks booking');

  const nextToMaint = deriveFacilityStatusFromMaintenance('Disponible', 'Fuera de servicio', []);
  assert.equal(nextToMaint, 'Fuera de servicio');
  const restored = deriveFacilityStatusFromMaintenance('Fuera de servicio', 'En condiciones', []);
  assert.equal(restored, 'Disponible');

  // 7. Role permissions
  assert.equal(canEditFacilitiesPro('Administrador'), true);
  assert.equal(canEditFacilitiesPro('Presidente'), true);
  assert.equal(canEditFacilitiesPro('Atleta/Deportista'), false);
  assert.equal(canManageFacilityMaintenance('Entrenador'), true);
  assert.equal(canManageFacilityMaintenance('Atleta/Deportista'), false);

  // 8. Legacy CSV adapter & maintenance bridge
  const legacySpaces = toLegacyFacilitySpaces(clubSeed.facilities, clubSeed.reservations);
  const legacyTickets = toLegacyMaintenanceTickets(clubSeed.maintenance);
  assert.equal(legacySpaces.length, clubSeed.facilities.length);
  assert.equal(legacyTickets.length, clubSeed.maintenance.length);

  // 9. Campus A* walk pathfinding avoids solid building wall colliders
  const wallColliders: WallColliderBox[] = [
    { minX: -10, maxX: 10, minZ: -5, maxZ: 5, minY: 0, maxY: 4, kind: 'wall' },
  ];
  const path = findWalkPathXZ({
    startX: 0,
    startZ: -20,
    goalX: 0,
    goalZ: 20,
    colliders: wallColliders,
    worldWidthM: 120,
    worldDepthM: 120,
  });
  assert.ok(path.length >= 3, 'Pathfinder returns multi-waypoint route around obstacle');
  const touchesObstacle = path.some((p) => p.x > -9.2 && p.x < 9.2 && p.z > -4.2 && p.z < 4.2);
  assert.equal(touchesObstacle, false, 'Waypoints route cleanly around solid building wall');

  console.log('ALL 12 FACILITIES PRO WORKFLOW ASSERTIONS PASSED');
}

runAllTests();
