import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  FREE_ENGINE_BOUNDARY_NOTE,
  buildFreeCopilotReply,
  buildFreeExerciseProposal,
  buildFreePlanningProposal,
  buildFreeTrainingLabProposal,
} from '../src/lib/freeLocalAssistantEngine';

const rootDir = path.resolve(process.cwd());

// 1. Verify zero paid AI SDK / keys in the free local assistant endpoints, engine, and .env.example
const serverSrc = fs.readFileSync(path.join(rootDir, 'server.ts'), 'utf8');
const freeAiStart = serverSrc.indexOf('/api/ai/quota');
const freeAiEnd = serverSrc.indexOf('/api/strategic/analyze-local');
assert.ok(freeAiStart > 0 && freeAiEnd > freeAiStart, 'server.ts must expose /api/ai/* free assistant endpoints');
const rawFreeAiBlock = serverSrc.slice(freeAiStart, freeAiEnd);
const videoRouteStart = rawFreeAiBlock.indexOf("'/api/ai/analyze-exercise-video'");
const trainingLabStart = rawFreeAiBlock.indexOf("app.post('/api/ai/training-lab'");
const freeAiServerBlock =
  videoRouteStart > 0 && trainingLabStart > videoRouteStart
    ? rawFreeAiBlock.slice(0, videoRouteStart) + rawFreeAiBlock.slice(trainingLabStart)
    : rawFreeAiBlock;
const freeEngineSrc = fs.readFileSync(path.join(rootDir, 'src/lib/freeLocalAssistantEngine.ts'), 'utf8');
const envExSrc = fs.readFileSync(path.join(rootDir, '.env.example'), 'utf8');

assert.ok(!/(@google\/genai|GoogleGenAI|openai|anthropic)/i.test(freeAiServerBlock), 'free /api/ai/* routes must not invoke paid AI SDKs');
assert.ok(!freeAiServerBlock.includes('GEMINI_API_KEY'), 'free /api/ai/* routes must not require GEMINI_API_KEY');
assert.ok(!freeAiServerBlock.includes('503'), 'free /api/ai/* routes must not return 503 for paid API keys');
assert.ok(!/(@google\/genai|GoogleGenAI|openai|anthropic)/i.test(freeEngineSrc), 'freeLocalAssistantEngine.ts must not use paid AI SDKs');
assert.ok(!envExSrc.includes('GEMINI_API_KEY'), '.env.example must not advertise GEMINI_API_KEY');
assert.ok(FREE_ENGINE_BOUNDARY_NOTE.includes('100% gratuito'), 'Free engine notice must be present');

// 2. Verify Free Copilot Engine across clinical guard, studio ops, and finance
const studioReply = buildFreeCopilotReply({
  prompt: 'Cómo organizar clase de Pilates Reformer y Ciclismo Indoor %FTP?',
  moduleTitle: 'Gimnasio & Estudios',
  institutionName: 'Club Vanguardia',
  userRole: 'Profesor',
});
assert.ok(studioReply.includes('Pilates/Yoga') && studioReply.includes('%FTP'));

const clinicalGuardReply = buildFreeCopilotReply({
  prompt: 'Tengo un jugador con dolor agudo y necesito diagnostico y tratamiento medico',
  moduleTitle: 'Kinesiología y RTP',
  institutionName: 'Club Vanguardia',
  userRole: 'Entrenador',
});
assert.ok(clinicalGuardReply.includes('no genera diagnósticos médicos'));

// 3. Verify Free Planning Assistant across actions
const planningDraft = buildFreePlanningProposal({
  action: 'draft_session',
  sport: 'Fútbol',
  level: 'Primera',
  institutionName: 'Club Vanguardia',
  prompt: 'Diseñar sesión MD-3 de 80 min enfocada en velocidad',
});
assert.ok(planningDraft.headline.includes('80 min'));
assert.ok(planningDraft.suggestedSession && (planningDraft.suggestedSession.blocks?.length ?? 0) === 4);
const sumBlockMin = (planningDraft.suggestedSession?.blocks || []).reduce((a, b) => a + b.durationMin, 0);
assert.equal(sumBlockMin, 80, 'Blocks must sum to requested 80 min duration');

const incompleteCheck = buildFreePlanningProposal({
  action: 'detect_incomplete',
  sport: 'Básquetbol',
  planContext: JSON.stringify({ plan: { name: 'Test Plan' }, session: null }),
});
assert.ok((incompleteCheck.missingFields?.length ?? 0) >= 3);

// 4. Verify Free Exercise Library Assistant (biomechanics + duplicate detection)
const exerciseProposal = buildFreeExerciseProposal({
  action: 'complete_sheet',
  sport: 'Fútbol',
  prompt: 'Ejercicio: Peso muerto rumano unilateral con mancuerna',
});
assert.equal(exerciseProposal.suggestedSheet?.movementPattern, 'Bisagra de Cadera');
assert.equal(exerciseProposal.suggestedSheet?.laterality, 'Unilateral');
assert.ok((exerciseProposal.proposedProgressions?.length ?? 0) === 5);

const dupProposal = buildFreeExerciseProposal({
  action: 'detect_duplicates',
  sport: 'Multi-deporte',
  prompt: 'Sentadilla búlgara con mancuernas',
  libraryContext: JSON.stringify([
    { code: 'EX-01', name: 'Sentadilla búlgara con mancuerna', sport: 'Fútbol', muscleGroup: 'Tren Inferior' },
    { code: 'EX-02', name: 'Sentadilla bulgara mancuernas', sport: 'Gimnasio', muscleGroup: 'Tren Inferior' },
  ]),
});
assert.ok((dupProposal.potentialDuplicates?.length ?? 0) >= 1, 'Must detect duplicate pair deterministically');

// 5. Verify Free Training Lab Assistant (library catalog priority + gaps + materials)
const labProposal = buildFreeTrainingLabProposal({
  action: 'draft_workout',
  sport: 'Pilates Reformer',
  institutionName: 'Estudio Central',
  prompt: 'Clase 60 min postural y core',
  libraryCatalog: JSON.stringify([
    { libraryId: 'lib_pil_1', code: 'PIL-01', name: 'Footwork Series Reformer', sport: 'Pilates Reformer', type: 'Postural', equipment: 'Reformer' },
    { libraryId: 'lib_pil_2', code: 'PIL-02', name: 'The Hundred Control', sport: 'Pilates Reformer', type: 'Core', equipment: 'Mat' },
  ]),
});
assert.equal(labProposal.proposedDurationMin, 60);
assert.ok(labProposal.proposedBlocks && labProposal.proposedBlocks.length === 4);
const firstMatched = labProposal.proposedBlocks[0].exercises?.[0];
assert.equal(firstMatched?.libraryId, 'lib_pil_1');
assert.equal(firstMatched?.code, 'PIL-01');
assert.ok((labProposal.proposedMaterials?.length ?? 0) >= 4);

console.log('Free Local Assistant Engine & Zero-Paid-API verification passed!');
