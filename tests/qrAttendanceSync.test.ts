import assert from 'node:assert/strict';
import {
  ATTENDANCE_UPDATED_EVENT,
  TV_SCHEDULE_UPDATED_EVENT,
  computeShiftStatus,
  getCombinedTodayScheduleSlots,
  getTodayAttendanceStatusIndex,
  loadGymTvSchedule,
  normalizeAttendanceMethod,
  reconcileServerAttendanceRecordsLocal,
  recordQuickAttendanceLocal,
  saveGymTvSchedule,
} from '../src/lib/attendanceQuickSync';

function setupMockBrowserEnvironment(): string[] {
  const store = new Map<string, string>();
  const dispatchedEvents: string[] = [];

  const mockStorage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };

  (globalThis as unknown as {
    window?: {
      localStorage: typeof mockStorage;
      dispatchEvent: (ev: { type: string }) => boolean;
    };
    localStorage?: typeof mockStorage;
    CustomEvent?: new (type: string, init?: { detail?: unknown }) => { type: string; detail?: unknown };
  }).window = {
    localStorage: mockStorage,
    dispatchEvent(ev: { type: string }) {
      dispatchedEvents.push(ev.type);
      return true;
    },
  };

  (globalThis as unknown as { localStorage?: typeof mockStorage }).localStorage = mockStorage;
  if (typeof globalThis.CustomEvent === 'undefined') {
    (globalThis as unknown as {
      CustomEvent: new (type: string, init?: { detail?: unknown }) => { type: string; detail?: unknown };
    }).CustomEvent = class MockCustomEvent {
      type: string;
      detail?: unknown;
      constructor(type: string, init?: { detail?: unknown }) {
        this.type = type;
        this.detail = init?.detail;
      }
    };
  }

  return dispatchedEvents;
}

function runQrAttendanceSyncTests() {
  const events = setupMockBrowserEnvironment();
  const instId = 'inst_qr_test';

  // 1. Method normalization preserves live QR/Kiosko channels and defaults unknown values safely
  assert.equal(normalizeAttendanceMethod('QR Pantalla TV'), 'QR Pantalla TV');
  assert.equal(normalizeAttendanceMethod(' QR Móvil '), 'QR Móvil');
  assert.equal(normalizeAttendanceMethod('Kiosko'), 'Kiosko');
  assert.equal(normalizeAttendanceMethod(''), 'Panel Principal');
  assert.equal(normalizeAttendanceMethod('Canal Desconocido'), 'Panel Principal');

  // 2. Quick attendance recording with QR Pantalla TV persists cell, index, and dispatches update event
  const qrRes = recordQuickAttendanceLocal({
    institutionId: instId,
    fullName: 'Lucia Fernandez',
    code: 'SOC-101',
    dni: '40111222',
    sportName: 'Funcional',
    categoryName: 'Sala Musculación',
    positionOrRole: 'Cliente',
    mark: 'P',
    actorName: 'QR Pantalla TV',
    method: 'QR Pantalla TV',
    professorName: 'Prof. Gómez',
    turnSlot: '19:00 - 20:00',
    dateISO: '2026-12-16',
    checkInTime: '19:04',
  });

  assert.equal(qrRes.cell.mark, 'P');
  assert.equal(qrRes.cell.method, 'QR Pantalla TV');
  assert.equal(qrRes.cell.checkInTime, '19:04');
  assert.ok(events.includes(ATTENDANCE_UPDATED_EVENT));

  // 3. Reconciling server records applies new check-ins and skips duplicates cleanly
  const appliedFirst = reconcileServerAttendanceRecordsLocal(instId, [
    {
      officialId: 'SOC-102',
      fullName: 'Mateo Rojas',
      dni: '39888777',
      role: 'Atleta/Deportista',
      discipline: 'Spinning',
      categoryName: 'Sala Cardio',
      professorName: 'Prof. Díaz',
      turnSlot: '20:00 - 21:00',
      mark: 'T',
      method: 'QR Móvil',
      dateISO: '2026-12-16',
      checkInTime: '20:09',
    },
  ]);
  assert.equal(appliedFirst, 1);

  const appliedDuplicate = reconcileServerAttendanceRecordsLocal(instId, [
    {
      officialId: 'SOC-102',
      fullName: 'Mateo Rojas',
      dni: '39888777',
      role: 'Atleta/Deportista',
      discipline: 'Spinning',
      categoryName: 'Sala Cardio',
      professorName: 'Prof. Díaz',
      turnSlot: '20:00 - 21:00',
      mark: 'T',
      method: 'QR Móvil',
      dateISO: '2026-12-16',
      checkInTime: '20:09',
    },
  ]);
  assert.equal(appliedDuplicate, 0);

  // 4. Gym TV schedule persistence, shift status computation, and today schedule aggregation
  const todayWeekday = new Date().getDay();
  saveGymTvSchedule(instId, [
    {
      id: 'slot_func_19',
      startTime: '19:00',
      endTime: '20:00',
      title: 'Funcional Nocturno',
      discipline: 'Funcional',
      coachName: 'Prof. Gómez',
      room: 'Sala A',
      weekdays: [todayWeekday],
    },
  ]);

  assert.ok(events.includes(TV_SCHEDULE_UPDATED_EVENT));
  assert.equal(loadGymTvSchedule(instId).length, 1);

  const refNow = new Date('2026-12-16T19:15:00');
  assert.equal(computeShiftStatus('19:00', '20:00', refNow), 'EN CURSO');
  assert.equal(computeShiftStatus('20:30', '21:30', refNow), 'PRÓXIMO');
  assert.equal(computeShiftStatus('17:00', '18:00', refNow), 'FINALIZADO');

  const combined = getCombinedTodayScheduleSlots(instId);
  assert.ok(combined.some((item) => item.id === 'slot_func_19' && item.coachName === 'Prof. Gómez'));

  // Today status index remains readable without errors
  const index = getTodayAttendanceStatusIndex(instId);
  assert.ok(Array.isArray(index.players));

  console.log('ALL_QR_ATTENDANCE_SYNC_TESTS_PASSED', {
    combinedSlots: combined.length,
    players: index.players.length,
  });
}

runQrAttendanceSyncTests();
