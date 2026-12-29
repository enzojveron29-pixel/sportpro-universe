import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import { SYSTEM_AREAS, SYSTEM_MODULES } from '../src/data/catalog';
import {
  ALL_PLATFORM_FUNCTIONS,
  FUNCTIONS_BY_MODULE_ID,
} from '../src/lib/platformCatalogExplorer';
import type { FunctionTemplateArchetype } from '../src/components/modules/shared/FocusedFunctionWorkbench';
import type { ModuleLayoutArchetype } from '../src/components/modules/shared/DomainTemplateViews';

// These UI modules import Vite assets. Give Node the same asset URL behavior
// while loading their exported specifications in this test.
registerHooks({
  load(url, context, nextLoad) {
    if (/^file:.*\.(jpg|jpeg|png|webp|svg)(\?.*)?$/i.test(url)) {
      return { format:'module', shortCircuit:true, source:'export default '+JSON.stringify(fileURLToPath(url)) };
    }
    if (/^file:.*\.css(\?.*)?$/i.test(url)) return { format:'module', shortCircuit:true, source:'export default {}' };
    return nextLoad(url, context);
  },
});
const { ECOSYSTEM_20_SPECS } = await import('../src/components/modules/domains/DomainSportsEcosystem20Modules');
const { MEMBER_ECOSYSTEM_SPECS } = await import('../src/components/modules/domains/DomainMemberSelfServiceModules');
const { SPORTPRO_NEW_20_SPECS } = await import('../src/components/modules/domains/DomainSportPro20NewAreasModules');
const { resolveFunctionTemplateBlueprint } = await import('../src/components/modules/shared/FocusedFunctionWorkbench');

const VALID_MODULE_LAYOUTS = new Set<ModuleLayoutArchetype>([
  'kanban_lanes',
  'matrix_grid',
  'timeline_schedule',
  'split_inspector',
  'comparison_table',
  'interactive_calculator',
  'live_timer_console',
  'meter_bars',
  'pass_qr_cards',
  'voting_poll_board',
  'checklist_onboarding',
  'compact_accordion_faq',
]);

const VALID_FUNCTION_ARCHETYPES = new Set<FunctionTemplateArchetype>([
  'calculator_studio',
  'verification_checklist',
  'ledger_ars',
  'schedule_timeline',
  'workflow_kanban',
  'clinical_wellness_log',
  'matrix_evaluator',
  'audit_register',
]);

function assertDistinctAreaModuleLayouts(
  specs: Record<string, { areaLabel: string; layout: ModuleLayoutArchetype; title: string }>,
  expectedModuleCount: number,
  expectedAreaCount: number,
  groupName: string
): void {
  const entries = Object.entries(specs);
  assert.equal(
    entries.length,
    expectedModuleCount,
    `${groupName}: expected ${expectedModuleCount} modules, got ${entries.length}`
  );

  const byArea = new Map<string, Array<{ id: string; layout: ModuleLayoutArchetype }>>();
  const usedLayouts = new Set<ModuleLayoutArchetype>();

  for (const [id, spec] of entries) {
    assert.ok(
      VALID_MODULE_LAYOUTS.has(spec.layout),
      `${groupName} module ${id} has invalid layout: ${spec.layout}`
    );
    usedLayouts.add(spec.layout);
    const list = byArea.get(spec.areaLabel) ?? [];
    list.push({ id, layout: spec.layout });
    byArea.set(spec.areaLabel, list);
  }

  assert.equal(
    byArea.size,
    expectedAreaCount,
    `${groupName}: expected ${expectedAreaCount} distinct areas, got ${byArea.size}`
  );

  for (const [areaLabel, mods] of byArea.entries()) {
    assert.equal(mods.length, 2, `${groupName} area "${areaLabel}" should have 2 modules`);
    assert.notEqual(
      mods[0].layout,
      mods[1].layout,
      `${groupName} area "${areaLabel}" has identical layout "${mods[0].layout}" on both modules (${mods[0].id} & ${mods[1].id})`
    );
  }

  assert.ok(
    usedLayouts.size >= 10,
    `${groupName}: expected broad layout variety (>=10), got ${usedLayouts.size}`
  );
}

// 1. Validate 40 Sports Ecosystem Modules (Areas 45–64)
assertDistinctAreaModuleLayouts(ECOSYSTEM_20_SPECS, 40, 20, 'SportsEcosystem20');

// 2. Validate 32 Member Self-Service Modules (Areas 65–80)
assertDistinctAreaModuleLayouts(MEMBER_ECOSYSTEM_SPECS, 32, 16, 'MemberSelfService16');

// 2b. Validate 40 New SportPro Modules (Areas 81–100)
assertDistinctAreaModuleLayouts(SPORTPRO_NEW_20_SPECS, 40, 20, 'SportProNew20');

// 3. Validate Catalog integrity (121 areas, >=334 modules, zero empty modules)
assert.equal(SYSTEM_AREAS.length, 121, `Expected 121 areas, got ${SYSTEM_AREAS.length}`);
assert.ok(SYSTEM_MODULES.length >= 334, `Expected >= 334 modules, got ${SYSTEM_MODULES.length}`);
assert.ok(
  ALL_PLATFORM_FUNCTIONS.length >= 2380,
  `Expected >= 2380 platform functions, got ${ALL_PLATFORM_FUNCTIONS.length}`
);

const areaNames = new Set(SYSTEM_AREAS.map((a) => a.name.trim().toLowerCase()));
assert.equal(areaNames.size, SYSTEM_AREAS.length, 'Duplicate area names detected');

const moduleIds = new Set(SYSTEM_MODULES.map((m) => m.id));
assert.equal(moduleIds.size, SYSTEM_MODULES.length, 'Duplicate module IDs detected');

const emptyModules = SYSTEM_MODULES.filter((m) => (FUNCTIONS_BY_MODULE_ID[m.id]?.length ?? 0) === 0);
assert.equal(
  emptyModules.length,
  0,
  `Expected all modules to have >=1 function, found empty: ${emptyModules.map((m) => m.id).join(', ')}`
);

// 4. Validate unique per-function template blueprint across ALL platform functions
const usedFnArchetypes = new Set<FunctionTemplateArchetype>();
const primaryLabels = new Set<string>();

for (const fn of ALL_PLATFORM_FUNCTIONS) {
  const bp = resolveFunctionTemplateBlueprint(fn);
  assert.ok(
    VALID_FUNCTION_ARCHETYPES.has(bp.archetype),
    `Invalid archetype for ${fn.code}: ${bp.archetype}`
  );
  assert.ok(bp.primaryFieldLabel.trim().length > 0, `Empty primaryFieldLabel on ${fn.code}`);
  assert.ok(bp.secondaryFieldLabel.trim().length > 0, `Empty secondaryFieldLabel on ${fn.code}`);
  assert.ok(bp.metricFieldLabel.trim().length > 0, `Empty metricFieldLabel on ${fn.code}`);
  assert.equal(bp.presets.length, 4, `Expected 4 presets on ${fn.code}`);
  assert.equal(bp.steps.length, 3, `Expected 3 steps on ${fn.code}`);
  assert.equal(bp.statuses.length, 3, `Expected 3 statuses on ${fn.code}`);
  assert.equal(bp.matrixSectors.length, 6, `Expected 6 matrixSectors on ${fn.code}`);

  usedFnArchetypes.add(bp.archetype);
  primaryLabels.add(bp.primaryFieldLabel);
}

assert.equal(
  usedFnArchetypes.size,
  VALID_FUNCTION_ARCHETYPES.size,
  `Expected all 8 function archetypes used, got ${usedFnArchetypes.size}`
);

assert.ok(
  primaryLabels.size >= 400,
  `Expected high uniqueness across function field labels (>=400), got ${primaryLabels.size}`
);

// 5. Verify multi-function modules in Areas 45–100 yield distinct blueprints per sibling function
let checkedPairs = 0;
for (const modId of [
  ...Object.keys(ECOSYSTEM_20_SPECS),
  ...Object.keys(MEMBER_ECOSYSTEM_SPECS),
  ...Object.keys(SPORTPRO_NEW_20_SPECS),
]) {
  const fns = FUNCTIONS_BY_MODULE_ID[modId] ?? [];
  assert.ok(fns.length >= 2, `Expected >=2 functions on ${modId}, got ${fns.length}`);
  const bp0 = resolveFunctionTemplateBlueprint(fns[0]);
  const bp1 = resolveFunctionTemplateBlueprint(fns[1]);
  assert.ok(
    bp0.primaryFieldLabel !== bp1.primaryFieldLabel || bp0.archetype !== bp1.archetype,
    `Sibling functions in ${modId} (${fns[0].code} & ${fns[1].code}) collapsed to identical template`
  );
  checkedPairs += 1;
}

// 6. Verify quick access presets were removed from StandaloneLoginView.tsx
const loginSource = fs.readFileSync(
  path.join(process.cwd(), 'src/components/StandaloneLoginView.tsx'),
  'utf8'
);
assert.equal(
  loginSource.includes('Accesos rápidos:'),
  false,
  'StandaloneLoginView.tsx must not render "Accesos rápidos:" quick credential presets'
);

console.log(
  `[uniqueTemplates.test] OK: 40 eco20 + 32 member + 40 new20 modules verified across ${SYSTEM_AREAS.length} areas; ${ALL_PLATFORM_FUNCTIONS.length} functions across ${usedFnArchetypes.size} archetypes (${primaryLabels.size} unique field labels, ${checkedPairs} module sibling pairs verified).`
);
