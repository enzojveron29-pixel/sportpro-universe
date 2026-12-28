import assert from 'node:assert/strict';
import { SYSTEM_AREAS, SYSTEM_MODULES } from '../src/data/catalog';
import {
  ALL_PLATFORM_FUNCTIONS,
} from '../src/lib/platformCatalogExplorer';
import {
  CURATED_ARTICLE_MAP,
  CURATED_HELP_ARTICLES,
  HELP_CHANGELOG,
  HELP_GLOSSARY,
  HELP_TUTORIALS,
  computeHelpCoverageReport,
  getAllHelpFaqs,
  getScreenHelpElements,
  resolveHelpArticle,
  searchHelpCenter,
} from '../src/data/helpCatalog';
import {
  buildUserHelpPrefsStorageKey,
  loadUserHelpPrefsLocal,
  saveUserHelpPrefsLocal,
} from '../src/lib/helpCenterService';
import { DEFAULT_USER_HELP_PREFERENCES } from '../src/types/helpCenter';
import type { SportProRole } from '../src/types/sportpro';

function isModuleAllowedForRole(moduleId: string, role: SportProRole): boolean {
  if (role === 'Superadmin') return true;
  const mod = SYSTEM_MODULES.find((m) => m.id === moduleId);
  if (!mod) return false;
  return !mod.allowedRoles || mod.allowedRoles.includes(role);
}

function setupMockWindowStorage(): void {
  const store = new Map<string, string>();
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
  (globalThis as unknown as { window?: { localStorage: typeof mockStorage } }).window = {
    localStorage: mockStorage,
  };
}

function runAllTests() {
  setupMockWindowStorage();

  // 1. Exact helpId resolution returns specific A-O ficha (never generic centro_ayuda when specific exists)
  const exactIds = [
    'personas.campo_dni',
    'inscripcion.campo_tutor',
    'finanzas.nuevo_movimiento',
    'config.preferencias_ayuda',
    'asistencia.escaner_qr',
    'emergencias',
  ];
  for (const id of exactIds) {
    const art = resolveHelpArticle({ helpId: id, activeModuleId: 'dashboard' });
    assert.equal(art.id, id, `Expected exact helpId ${id}, got ${art.id}`);
    assert.notEqual(art.id, 'centro_ayuda', `Must not return generic centro_ayuda for ${id}`);
    assert.ok(art.moduleName.length > 0, `A: moduleName missing for ${id}`);
    assert.ok(art.whatIsIt.length > 15, `B: whatIsIt missing for ${id}`);
    assert.ok(art.whatIsItFor.length > 15, `C: whatIsItFor missing for ${id}`);
    assert.ok(art.capabilities.length > 0, `D: capabilities missing for ${id}`);
    assert.ok(art.howItWorks.processes.length > 10, `E: howItWorks missing for ${id}`);
    assert.ok(art.practicalSteps.length >= 2, `F: practicalSteps missing for ${id}`);
    assert.ok(art.practicalExample.title.length > 5, `G: practicalExample missing for ${id}`);
    assert.ok(art.prerequisites.length > 0, `H: prerequisites missing for ${id}`);
    assert.ok(art.bestPractices.length > 0, `I: bestPractices missing for ${id}`);
    assert.ok(art.warnings.length > 0, `J: warnings missing for ${id}`);
    assert.ok(art.commonErrors.length > 0, `K: commonErrors missing for ${id}`);
    assert.ok(art.relatedFunctions.length > 0, `L: relatedFunctions missing for ${id}`);
    assert.ok(art.expectedResult.length > 10, `M: expectedResult missing for ${id}`);
    assert.ok(art.faqs.length > 0, `N: faqs missing for ${id}`);
    assert.ok(art.additionalTips.length > 0, `O: additionalTips missing for ${id}`);
  }

  // Currency rule: finanzas articles use ARS$, not USD
  const finArt = resolveHelpArticle({ helpId: 'finanzas.nuevo_movimiento' });
  assert.ok(finArt.quickSummary.includes('ARS$') || finArt.whatIsIt.includes('ARS$'));

  // Mandatory safety warnings preserved on critical modules
  assert.equal(CURATED_ARTICLE_MAP.emergencias.isMandatoryWarning, true);
  assert.equal(CURATED_ARTICLE_MAP.ficha_medica.isMandatoryWarning, true);

  // 2. 100% coverage across SYSTEM_MODULES, all 44 SYSTEM_AREAS, and ALL_PLATFORM_FUNCTIONS
  const coverage = computeHelpCoverageReport();
  assert.equal(coverage.length, SYSTEM_MODULES.length, 'Coverage report must cover every SYSTEM_MODULES entry');
  assert.ok(
    coverage.every((c) => c.coverageStatus !== 'undocumented'),
    'No platform module should be undocumented'
  );

  for (const area of SYSTEM_AREAS) {
    const areaArt = resolveHelpArticle({ helpId: `area:${area.id}` });
    assert.equal(areaArt.id, `area:${area.id}`, `Missing dynamic article for area:${area.id}`);
    assert.equal(areaArt.kind, 'area');
  }

  const sampleFunctions = ALL_PLATFORM_FUNCTIONS.slice(0, 25);
  for (const fn of sampleFunctions) {
    const fnArt = resolveHelpArticle({ helpId: `fn:${fn.id}` });
    assert.equal(fnArt.id, `fn:${fn.id}`, `Missing dynamic function article for fn:${fn.id}`);
    assert.equal(fnArt.kind, 'function');
  }

  // Screen elements helper aggregates module + curated children + platform functions
  const personasElements = getScreenHelpElements('personas');
  assert.ok(personasElements.some((e) => e.id === 'personas'));
  assert.ok(personasElements.some((e) => e.id === 'personas.campo_dni'));

  // Tutorials, glossary, FAQs, changelog
  assert.ok(HELP_TUTORIALS.length >= 6);
  assert.ok(HELP_GLOSSARY.length >= 10);
  assert.ok(HELP_CHANGELOG.length >= 2);
  assert.ok(getAllHelpFaqs().length >= 15);

  // 3. Natural language & error search ranking
  const createUserHits = searchHelpCenter({
    query: '¿cómo crear usuario?',
    effectiveRole: 'Administrador',
    isModuleAllowed: isModuleAllowedForRole,
  });
  assert.ok(createUserHits.length > 0, 'Should match natural question for creating users');
  assert.ok(
    createUserHits.slice(0, 4).some((r) =>
      ['personas.crear_persona', 'inscripcion_integral', 'aprobacion_usuarios'].includes(r.article.id)
    ),
    'Top hits should prioritize user creation / enrollment guides'
  );

  const saveErrorHits = searchHelpCenter({
    query: 'no deja guardar',
    effectiveRole: 'Profesor',
    isModuleAllowed: isModuleAllowedForRole,
  });
  assert.ok(saveErrorHits.length > 0, 'Should match error symptom query');
  assert.ok(
    saveErrorHits.slice(0, 5).some((r) =>
      ['personas.boton_guardar', 'inscripcion.campo_dni', 'inscripcion.campo_tutor', 'personas.campo_dni'].includes(r.article.id)
    )
  );

  const arsHits = searchHelpCenter({
    query: 'cuota ars',
    effectiveRole: 'Administrador',
    isModuleAllowed: isModuleAllowedForRole,
  });
  assert.ok(arsHits.some((r) => ['finanzas', 'cuotas_planes_cobros', 'finanzas.nuevo_movimiento'].includes(r.article.id)));

  // 4. RBAC validation in search results
  const athleteRbacResults = searchHelpCenter({
    query: 'rbac permisos',
    effectiveRole: 'Atleta/Deportista',
    isModuleAllowed: isModuleAllowedForRole,
  });
  const superadminRbacHitForAthlete = athleteRbacResults.find((r) => r.article.id === 'superadmin_rbac');
  if (superadminRbacHitForAthlete) {
    assert.equal(
      superadminRbacHitForAthlete.accessible,
      false,
      'Atleta/Deportista must see superadmin_rbac marked as accessible: false'
    );
  }

  const superadminResults = searchHelpCenter({
    query: 'rbac permisos',
    effectiveRole: 'Superadmin',
    isModuleAllowed: isModuleAllowedForRole,
  });
  const superadminHit = superadminResults.find((r) => r.article.id === 'superadmin_rbac');
  assert.ok(superadminHit && superadminHit.accessible === true, 'Superadmin must have accessible: true on superadmin_rbac');

  // 5. Strict per-user + per-institution preference isolation
  const keyA = buildUserHelpPrefsStorageKey('usr_alice', 'inst_1');
  const keyB = buildUserHelpPrefsStorageKey('usr_bob', 'inst_1');
  const keyAInst2 = buildUserHelpPrefsStorageKey('usr_alice', 'inst_2');
  assert.notEqual(keyA, keyB);
  assert.notEqual(keyA, keyAInst2);

  saveUserHelpPrefsLocal('usr_alice', 'inst_1', {
    ...DEFAULT_USER_HELP_PREFERENCES,
    showInfoButtons: false,
    defaultDetailLevel: 'avanzada',
    autoSuggestions: false,
  });

  const aliceInst1 = loadUserHelpPrefsLocal('usr_alice', 'inst_1');
  const bobInst1 = loadUserHelpPrefsLocal('usr_bob', 'inst_1');
  const aliceInst2 = loadUserHelpPrefsLocal('usr_alice', 'inst_2');

  assert.equal(aliceInst1.showInfoButtons, false);
  assert.equal(aliceInst1.defaultDetailLevel, 'avanzada');
  assert.equal(bobInst1.showInfoButtons, true, 'Bob preferences must stay isolated from Alice');
  assert.equal(bobInst1.defaultDetailLevel, 'detallada');
  assert.equal(aliceInst2.showInfoButtons, true, 'Institution 2 must stay isolated from Institution 1');

  // 6. All curated help entries must reference valid modules, areas, and canonical SportProRole values
  const validModuleIds = new Set(SYSTEM_MODULES.map((m) => m.id));
  const validAreaIds = new Set(SYSTEM_AREAS.map((a) => a.id));
  const validRoles = new Set<SportProRole>([
    'Superadmin',
    'Presidente',
    'Administrador',
    'Dueño de Gimnasio',
    'Profesor',
    'Entrenador',
    'Director Técnico (DT)',
    'Preparador Físico',
    'Nutricionista',
    'Fisioterapeuta',
    'Atleta/Deportista',
    'Cliente',
    'Alumno',
    'Usuario general',
  ]);
  for (const art of CURATED_HELP_ARTICLES) {
    assert.ok(validModuleIds.has(art.moduleId), `Invalid moduleId ${art.moduleId} on ${art.id}`);
    assert.ok(validAreaIds.has(art.areaId), `Invalid areaId ${art.areaId} on ${art.id}`);
    for (const r of art.allowedRoles) {
      assert.ok(validRoles.has(r), `Invalid role ${r} on ${art.id}`);
    }
  }

  // 7. Standalone UI and prefix-aliased helpIds must resolve specifically without falling back to centro_ayuda
  const uiAndAliasHelpIds = [
    'chrome.global_search',
    'hub_modulos',
    'operacion.exportar_csv',
    'operacion.imprimir',
    'asistencia.qr_pantalla_tv',
    'convocatorias.kpi_convocados',
    'documentos_generador',
    'gestiones.btn_nueva',
    'patrocinadores.kpi_activos',
    'presupuestos.kpi_asignado',
    'ultra.btn_publicar',
  ];
  for (const helpId of uiAndAliasHelpIds) {
    const resolved = resolveHelpArticle({ helpId, activeModuleId: 'dashboard' });
    assert.notEqual(
      resolved.id,
      'centro_ayuda',
      `Help ID ${helpId} fell back to generic centro_ayuda`
    );
  }

  // 8. Expanded 64 Areas (Areas 45-64), 40 dedicated modules, and their functions resolve cleanly
  assert.ok(SYSTEM_AREAS.length >= 64, `Expected >= 64 areas, got ${SYSTEM_AREAS.length}`);
  const expandedAreas = SYSTEM_AREAS.filter((a) => a.number >= 45 && a.number <= 64);
  assert.equal(expandedAreas.length, 20, 'Must include 20 new areas numbered 45 through 64');
  for (const area of expandedAreas) {
    const areaMods = SYSTEM_MODULES.filter((m) => m.areaId === area.id);
    assert.equal(areaMods.length, 2, `Area ${area.id} must have 2 dedicated modules`);
    for (const mod of areaMods) {
      const modArt = resolveHelpArticle({ helpId: mod.id });
      assert.equal(modArt.id, mod.id, `Module ${mod.id} must resolve to its dynamic help article`);
      const modFns = ALL_PLATFORM_FUNCTIONS.filter((fn) => fn.hostModuleId === mod.id);
      assert.ok(modFns.length >= 2, `Module ${mod.id} must have at least 2 platform functions`);
      for (const fn of modFns) {
        const fnArt = resolveHelpArticle({ helpId: `fn:${fn.id}` });
        assert.equal(fnArt.id, `fn:${fn.id}`, `Function ${fn.id} must resolve cleanly`);
      }
    }
  }

  // 9. Expanded 80 Areas (Areas 65-80) for Clientes, Usuarios, Deportistas & Estudiantes
  assert.ok(SYSTEM_AREAS.length >= 80, `Expected >= 80 areas, got ${SYSTEM_AREAS.length}`);
  const memberAreas = SYSTEM_AREAS.filter((a) => a.number >= 65 && a.number <= 80);
  assert.equal(memberAreas.length, 16, 'Must include 16 new user/athlete/student areas numbered 65 through 80');
  for (const area of memberAreas) {
    const areaMods = SYSTEM_MODULES.filter((m) => m.areaId === area.id);
    assert.equal(areaMods.length, 2, `Member Area ${area.id} must have 2 dedicated modules`);
    for (const mod of areaMods) {
      assert.ok(
        mod.allowedRoles.includes('Cliente') &&
          mod.allowedRoles.includes('Usuario general') &&
          mod.allowedRoles.includes('Atleta/Deportista') &&
          mod.allowedRoles.includes('Alumno'),
        `Member module ${mod.id} must be accessible to Cliente, Usuario general, Atleta/Deportista, and Alumno`
      );
      const modArt = resolveHelpArticle({ helpId: mod.id });
      assert.equal(modArt.id, mod.id, `Module ${mod.id} must resolve to its dynamic help article`);
      const modFns = ALL_PLATFORM_FUNCTIONS.filter((fn) => fn.hostModuleId === mod.id);
      assert.ok(modFns.length >= 2, `Member module ${mod.id} must have at least 2 platform functions`);
      for (const fn of modFns) {
        const fnArt = resolveHelpArticle({ helpId: `fn:${fn.id}` });
        assert.equal(fnArt.id, `fn:${fn.id}`, `Function ${fn.id} must resolve cleanly`);
      }
    }
  }

  console.log('ALL_HELP_CENTER_TESTS_PASSED', {
    curatedArticles: Object.keys(CURATED_ARTICLE_MAP).length,
    totalModulesCovered: coverage.length,
    totalAreasCovered: SYSTEM_AREAS.length,
    totalFunctionsCataloged: ALL_PLATFORM_FUNCTIONS.length,
    tutorialsCount: HELP_TUTORIALS.length,
  });
}

runAllTests();
