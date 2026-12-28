import assert from 'node:assert/strict';
import {
  ConvocatoriaRecord,
  DEFAULT_WHATSAPP_CHECKLIST,
  DEFAULT_WHATSAPP_GREETING,
  DEFAULT_WHATSAPP_IMPORTANT,
  buildConvocatoriaEntriesFromPersonas,
  buildSeedConvocatorias,
  buildWhatsAppShareUrl,
  computeConvocatoriaControl,
  computePlayerConvocatoriaStats,
  computeSquadSuggestion,
  formatCategoryFirstCallupTitle,
  formatConvocatoriaWhatsApp,
  formatSpanishDateLabel,
  resolveEffectivePlayers,
  subtractMinutesFromHHMM,
} from '../src/lib/convocatoriasPure';
import { CentralPersonRecord } from '../src/lib/personasFirestore';

function makePersona(overrides: Partial<CentralPersonRecord> & { id: string; fullName: string }): CentralPersonRecord {
  return {
    institutionId: 'inst_vanguardia',
    ownerUid: 'owner_1',
    legajoCode: `LEG-${overrides.id}`,
    dedupeHash: `hash-${overrides.id}`,
    profileKind: 'Deportista',
    roleTag: 'Deportista',
    primaryDiscipline: 'Fútbol',
    disciplineIds: ['disc_futbol'],
    categoryName: 'Primera División',
    groupNames: ['Plantel Superior'],
    squadRole: 'Titular',
    jerseyNumber: '10',
    positionOrSpecialty: 'Mediocampista',
    status: 'Habilitado',
    isMinor: false,
    minorProtectionLevel: 'standard',
    availabilityPct: 95,
    attendancePct: 92,
    medicalBadge: 'Vigente',
    feeStatus: 'Al día',
    passportScore: 84,
    smartQrCode: `QR-${overrides.id}`,
    guardianUids: [],
    createdAtISO: '2026-01-10T10:00:00.000Z',
    updatedAtISO: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}

function runAllTests() {
  // 1. Exact WhatsApp format matching user's exact specification
  const waConv: ConvocatoriaRecord = {
    id: 'conv_wa_1',
    institutionId: 'inst_vanguardia',
    ownerUid: 'dt_1',
    ownerName: 'DT Carlos',
    eventType: 'Partido',
    title: 'Partido — Primera División',
    category: 'Primera División',
    discipline: 'Fútbol',
    localTeam: 'Local',
    visitorTeam: 'Visitante',
    dateISO: '2026-10-10',
    dateLabel: 'Sábado 10/10',
    matchTime: '16:00',
    presentationTime: '15:10',
    venue: 'Es donde se juega',
    attire: 'Oficial',
    targetSquadSize: 18,
    status: 'Abierta',
    matchResult: '',
    dtSummaryObservation: '',
    whatsappGreeting: DEFAULT_WHATSAPP_GREETING,
    whatsappImportantNote: DEFAULT_WHATSAPP_IMPORTANT,
    whatsappChecklist: [...DEFAULT_WHATSAPP_CHECKLIST],
    players: [
      {
        personId: 'p1',
        name: 'Mateo Valenzuela',
        dorsal: 9,
        position: 'DEL',
        selectionStatus: 'convocado',
        rsvpStatus: 'confirmado',
        tacticalRole: 'titular',
        minutesPlayed: 0,
        attendanceOutcome: 'pendiente',
        dtObservation: '',
      },
      {
        personId: 'p2',
        name: 'Thiago Acosta',
        dorsal: 10,
        position: 'MED',
        selectionStatus: 'suplente',
        rsvpStatus: 'pendiente',
        tacticalRole: 'suplente',
        minutesPlayed: 0,
        attendanceOutcome: 'pendiente',
        dtObservation: '',
      },
      {
        personId: 'p3',
        name: 'Lucas Bajas',
        dorsal: 4,
        position: 'DEF',
        selectionStatus: 'convocado',
        rsvpStatus: 'no_asiste',
        declineReason: 'Fiebre',
        tacticalRole: 'titular',
        minutesPlayed: 0,
        attendanceOutcome: 'no_asistio',
        dtObservation: '',
      },
      {
        personId: 'p4',
        name: 'Pedro Descartado',
        dorsal: 22,
        position: 'ARQ',
        selectionStatus: 'no_convocado',
        rsvpStatus: 'pendiente',
        tacticalRole: 'suplente',
        minutesPlayed: 0,
        attendanceOutcome: 'pendiente',
        dtObservation: '',
      },
    ],
    memberRsvps: {},
    createdAtISO: '2026-10-08T10:00:00.000Z',
    updatedAtISO: '2026-10-08T10:00:00.000Z',
  };

  const expectedMessage = [
    '¡Buenas Tardes, familia paso lista de citados para mañana Domingo!',
    '',
    '⚽Local🆚 Visitante',
    '🏟️  Lugar: Es donde se juega',
    '⏰ Estar a las 15:10 hs.',
    '',
    '💧 IMPORTANTE: Ser Puntuales y llevar una botellita de agua',
    '',
    '📋 CONVOCADOS:',
    '- Mateo Valenzuela',
    '- Thiago Acosta',
    '⚠️ NO OLVIDAR:',
    '',
    '🛡️ Canilleras',
    '🧦 Medias Negras',
    '🪪 DNI',
    '💧 Botellita de agua',
  ].join('\n');

  const actualMessage = formatConvocatoriaWhatsApp(waConv);
  assert.equal(actualMessage, expectedMessage, 'WhatsApp message must match exact requested template');

  const withDorsalAndSup = formatConvocatoriaWhatsApp(waConv, {
    includeDorsal: true,
    includeSuplentesTag: true,
    excludeDeclined: false,
  });
  assert.ok(withDorsalAndSup.includes('- #9 Mateo Valenzuela'));
  assert.ok(withDorsalAndSup.includes('- #10 Thiago Acosta (Suplente)'));
  assert.ok(withDorsalAndSup.includes('- #4 Lucas Bajas'));
  assert.ok(!withDorsalAndSup.includes('Pedro Descartado'), 'No convocados should never appear in WhatsApp list');

  const waUrl = buildWhatsAppShareUrl(actualMessage);
  assert.ok(waUrl.startsWith('https://wa.me/?text='));
  assert.ok(waUrl.includes(encodeURIComponent('⚠️ NO OLVIDAR:')));

  // 2. RSVP merge (resolveEffectivePlayers) + Control Counters
  const convWithMemberRsvp: ConvocatoriaRecord = {
    ...waConv,
    memberRsvps: {
      uid_thiago: {
        uid: 'uid_thiago',
        personId: 'p2',
        playerName: 'Thiago Acosta',
        status: 'confirmado',
        updatedAtISO: '2026-10-09T12:00:00.000Z',
      },
    },
  };
  const effective = resolveEffectivePlayers(convWithMemberRsvp);
  const thiago = effective.find((p) => p.personId === 'p2');
  assert.equal(thiago?.rsvpStatus, 'confirmado', 'Member self-RSVP overrides older pending state');

  const control = computeConvocatoriaControl(convWithMemberRsvp);
  assert.equal(control.calledCount, 3);
  assert.equal(control.confirmadosCount, 2);
  assert.equal(control.pendientesRsvpCount, 0);
  assert.equal(control.noAsistiranCount, 1);
  assert.equal(control.replacementNeeded[0]?.personId, 'p3');

  // 3. Automatic Squad Suggestion Engine ("🤖 Sugerir plantel")
  const roster: CentralPersonRecord[] = [
    makePersona({ id: 'a1', fullName: 'Nicolás Herrera', jerseyNumber: '1', positionOrSpecialty: 'Arquero', attendancePct: 98, passportScore: 88 }),
    makePersona({ id: 'a2', fullName: 'Bruno Díaz', jerseyNumber: '4', positionOrSpecialty: 'Defensor Lateral', attendancePct: 96, passportScore: 90 }),
    makePersona({ id: 'a3', fullName: 'Julián Méndez', jerseyNumber: '5', positionOrSpecialty: 'Volante Central', attendancePct: 80, passportScore: 95 }),
    makePersona({ id: 'a4', fullName: 'Franco Ríos', jerseyNumber: '7', positionOrSpecialty: 'Delantero Extremo', attendancePct: 99, passportScore: 76 }),
    makePersona({ id: 'a5', fullName: 'Lesionado Test', jerseyNumber: '11', positionOrSpecialty: 'Delantero', status: 'Lesionado', attendancePct: 100, passportScore: 99 }),
    makePersona({ id: 'a6', fullName: 'Apto Vencido', jerseyNumber: '6', positionOrSpecialty: 'Defensor Central', medicalBadge: 'Vencido', attendancePct: 100, passportScore: 99 }),
  ];

  const suggestion = computeSquadSuggestion({
    persons: roster,
    category: 'Primera División',
    targetCount: 4,
    objective: 'rendimiento',
    evaluations: [
      {
        id: 'ev1',
        athleteId: 'a3',
        athleteName: 'Julián Méndez',
        dateISO: '2026-10-01',
        battery: 'Resistencia Aeróbica',
        testName: 'Yo-Yo IR1',
        value: 2120,
        unit: 'm',
        benchmark: 1900,
        percentile: 94,
        evaluator: 'PF',
        notes: '',
      },
    ],
  });

  const injuredCand = suggestion.candidates.find((c) => c.person.id === 'a5');
  const expiredCand = suggestion.candidates.find((c) => c.person.id === 'a6');
  assert.equal(injuredCand?.eligible, false, 'Injured player must be marked ineligible');
  assert.equal(expiredCand?.eligible, false, 'Expired medical clearance must be marked ineligible');

  const chosenEntries = suggestion.proposedEntries.filter((e) => e.selectionStatus !== 'no_convocado');
  assert.equal(chosenEntries.length, 4, 'Should select 4 eligible players matching targetCount');
  assert.ok(!chosenEntries.some((e) => e.personId === 'a5' || e.personId === 'a6'), 'Ineligible players cannot be proposed');

  // 4. Season Player History & Stats
  const prevMatch: ConvocatoriaRecord = {
    ...waConv,
    id: 'conv_prev_1',
    dateISO: '2026-10-03',
    status: 'Finalizada',
    matchResult: '3 - 1',
    players: [
      {
        personId: 'p1',
        name: 'Mateo Valenzuela',
        dorsal: 9,
        position: 'DEL',
        selectionStatus: 'convocado',
        rsvpStatus: 'confirmado',
        tacticalRole: 'titular',
        minutesPlayed: 84,
        attendanceOutcome: 'asistio',
        dtObservation: 'Doblete decisivo.',
      },
    ],
  };

  const prevMatch2: ConvocatoriaRecord = {
    ...waConv,
    id: 'conv_prev_2',
    dateISO: '2026-09-26',
    status: 'Finalizada',
    matchResult: '1 - 1',
    players: [
      {
        personId: 'p1',
        name: 'Mateo Valenzuela',
        dorsal: 9,
        position: 'DEL',
        selectionStatus: 'suplente',
        rsvpStatus: 'no_asiste',
        tacticalRole: 'suplente',
        minutesPlayed: 0,
        attendanceOutcome: 'no_asistio',
        dtObservation: 'Ausente con aviso.',
      },
    ],
  };

  const stats = computePlayerConvocatoriaStats([prevMatch, prevMatch2], {
    id: 'p1',
    fullName: 'Mateo Valenzuela',
  });
  assert.equal(stats.totalConvocatorias, 2);
  assert.equal(stats.titularCount, 1);
  assert.equal(stats.suplenteCount, 1);
  assert.equal(stats.asistenciasCount, 1);
  assert.equal(stats.noAsistioCount, 1);
  assert.equal(stats.totalMinutesPlayed, 84);

  // 5. Helpers & Seed Builders
  assert.equal(subtractMinutesFromHHMM('16:00', 50), '15:10');
  assert.ok(formatSpanishDateLabel('2026-10-10').includes('10/10'));
  const built = buildConvocatoriaEntriesFromPersonas(roster);
  assert.equal(built.length, roster.length);
  const seeded = buildSeedConvocatorias('inst_vanguardia', 'Club Vanguardia', roster);
  assert.equal(seeded.length, 0);
  assert.equal(
    formatCategoryFirstCallupTitle('Partido — Primera División', 'Primera División', 'Partido'),
    'Primera División — Partido'
  );
  assert.equal(
    formatCategoryFirstCallupTitle('Sub-17 — Torneo', 'Sub-17', 'Torneo'),
    'Sub-17 — Torneo'
  );

  console.log('✅ All Convocatorias tests passed!');
}

runAllTests();
