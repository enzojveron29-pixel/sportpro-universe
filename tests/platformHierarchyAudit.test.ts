import assert from 'node:assert/strict';
import { SYSTEM_AREAS, SYSTEM_MODULES } from '../src/data/catalog';
import { ALL_PLATFORM_FUNCTIONS, evaluateFunctionForSelection } from '../src/lib/platformCatalogExplorer';
import {
  getModuleClassification,
  getPrincipalAreaForAreaId,
  getPrincipalAreaForModule,
  MODULE_CLASSIFICATION_OVERRIDES,
  NON_CLINICAL_HEALTH_MODULE_IDS,
  PRINCIPAL_AREAS,
  resolveHierarchyBreadcrumb,
} from '../src/lib/platformHierarchy';
import { CURATED_HELP_ARTICLES } from '../src/data/helpCatalog';

// 1. All 12 Principal Areas exist, have unique IDs, and map 100% of SYSTEM_AREAS with zero duplicates or orphans
assert.equal(PRINCIPAL_AREAS.length, 12, 'Debe haber exactamente 12 Áreas Principales (Nivel 1)');
const seenSubareas = new Set<string>();
const systemAreaIds = new Set(SYSTEM_AREAS.map((a) => a.id));

for (const pa of PRINCIPAL_AREAS) {
  assert.ok(pa.subareaIds.length > 0, `Área Principal ${pa.id} no puede estar vacía`);
  for (const subId of pa.subareaIds) {
    assert.ok(systemAreaIds.has(subId), `Subárea desconocida "${subId}" en ${pa.id}`);
    assert.ok(!seenSubareas.has(subId), `Subárea duplicada "${subId}" en Nivel 1`);
    seenSubareas.add(subId);
  }
}

assert.equal(
  seenSubareas.size,
  SYSTEM_AREAS.length,
  `La cobertura de Subáreas debe ser exacta (${seenSubareas.size}/${SYSTEM_AREAS.length})`
);

// 2. Every module resolves to one canonical Nivel 1 Principal Area + Nivel 2 Subárea without losing RBAC roles
const moduleById = new Map(SYSTEM_MODULES.map((m) => [m.id, m]));
assert.equal(moduleById.size, SYSTEM_MODULES.length, 'Todos los module.id deben ser únicos');

for (const mod of SYSTEM_MODULES) {
  assert.ok(mod.allowedRoles.length > 0, `El módulo ${mod.id} debe conservar sus roles RBAC`);
  const pa = getPrincipalAreaForModule(mod.id);
  assert.ok(pa && pa.id.startsWith('pa_'), `El módulo ${mod.id} debe resolver a un Área Principal válida`);
  assert.equal(
    pa.id,
    getPrincipalAreaForAreaId(mod.areaId).id,
    `El módulo ${mod.id} debe coincidir entre módulo y área padre`
  );
  const breadcrumb = resolveHierarchyBreadcrumb(mod.id);
  assert.ok(breadcrumb, `resolveHierarchyBreadcrumb(${mod.id}) debe resolver`);
  assert.equal(breadcrumb.module.id, mod.id);
  assert.equal(breadcrumb.subarea.id, mod.areaId);
  assert.equal(breadcrumb.principalArea.id, pa.id);
}

// 3. Reclassified modules match their exact canonical domain locations
const expectedLocations: Record<string, { areaId: string; principalId: string }> = {
  gestion_universal: { areaId: 'area_operacion', principalId: 'pa_operacion' },
  centro_ayuda: { areaId: 'area_sistema', principalId: 'pa_herramientas' },
  rewards: { areaId: 'area_marketing_socios', principalId: 'pa_comunidad' },
  musica: { areaId: 'area_instalaciones', principalId: 'pa_instalaciones' },
  fan_engagement: { areaId: 'area_marketing_socios', principalId: 'pa_comunidad' },
  abp_balon_parado: { areaId: 'area_entrenamiento', principalId: 'pa_entrenamiento' },
  giras_logistica: { areaId: 'area_logistica_viajes', principalId: 'pa_operacion' },
  cursos: { areaId: 'area_academia', principalId: 'pa_personas' },
  documentos: { areaId: 'area_herramientas', principalId: 'pa_herramientas' },
  streaming_vivo: { areaId: 'area_audiovisual_broadcast_club', principalId: 'pa_comunidad' },
  bolsa_equipamiento: { areaId: 'area_instalaciones', principalId: 'pa_instalaciones' },
};

for (const [modId, expected] of Object.entries(expectedLocations)) {
  const mod = moduleById.get(modId);
  assert.ok(mod, `Falta módulo reubicado ${modId}`);
  assert.equal(mod.areaId, expected.areaId, `${modId} debe pertenecer a ${expected.areaId}`);
  assert.equal(
    getPrincipalAreaForModule(modId).id,
    expected.principalId,
    `${modId} debe mapear a ${expected.principalId}`
  );
}

// 4. Every secondaryLink across MODULE_CLASSIFICATION_OVERRIDES points to valid existing modules (no broken shortcuts)
for (const [modId, meta] of Object.entries(MODULE_CLASSIFICATION_OVERRIDES)) {
  assert.ok(moduleById.has(modId), `Override referencia módulo inexistente "${modId}"`);
  for (const link of meta.secondaryLinks) {
    assert.ok(
      moduleById.has(link.targetModuleId),
      `secondaryLink de "${modId}" apunta a módulo inexistente "${link.targetModuleId}"`
    );
    assert.notEqual(link.targetModuleId, modId, `${modId} no debe enlazarse a sí mismo`);
  }
  const cls = getModuleClassification(modId);
  assert.ok(cls.purpose.length > 10 && cls.domainGroup.length > 3);
}

// 5. All 2,384+ internal functions resolve cleanly to an existing canonical host module & 4-level breadcrumb
assert.ok(ALL_PLATFORM_FUNCTIONS.length >= 2300, 'Deben existir todas las funciones internas');
for (const fn of ALL_PLATFORM_FUNCTIONS) {
  assert.ok(
    moduleById.has(fn.hostModuleId),
    `La función "${fn.id}" (${fn.code}) apunta a hostModuleId inexistente "${fn.hostModuleId}"`
  );
  const res = resolveHierarchyBreadcrumb(fn.hostModuleId, fn.code);
  assert.ok(res, `Breadcrumb debe resolver para función ${fn.code}`);
  assert.equal(res.activeFunction?.code, fn.code, `Función activa debe coincidir con ${fn.code}`);
}

// 6. Non-clinical health/evaluation functions are not marked as requiring clinical restriction
for (const modId of NON_CLINICAL_HEALTH_MODULE_IDS) {
  const fns = ALL_PLATFORM_FUNCTIONS.filter(
    (f) => f.hostModuleId === modId && f.kind === 'universal_gestion'
  );
  for (const fn of fns) {
    assert.equal(
      fn.requiresClinicalRestriction,
      false,
      `La función no clínica ${fn.code} (${modId}) no debe marcarse como historia clínica restringida`
    );
    const ev = evaluateFunctionForSelection(fn, 'Profesor', 'ALL_SECTORS', null);
    assert.equal(
      ev.visibleForRole,
      true,
      `Profesor debe conservar acceso a la función de evaluación no clínica ${fn.code} (${modId})`
    );
  }
}

// 7. Curated help articles keep valid areaId synchronization for moved modules
for (const art of CURATED_HELP_ARTICLES) {
  if (art.moduleId && expectedLocations[art.moduleId] && art.areaId) {
    const expectedArea = moduleById.get(art.moduleId)!.areaId;
    assert.equal(
      art.areaId,
      expectedArea,
      `Artículo de ayuda "${art.id}" debe sincronizar areaId (${art.areaId}) con módulo ${art.moduleId} (${expectedArea})`
    );
  }
}

console.log(
  `platformHierarchyAudit OK: ${PRINCIPAL_AREAS.length} Áreas Principales, ${SYSTEM_AREAS.length} Subáreas, ${SYSTEM_MODULES.length} Módulos, ${ALL_PLATFORM_FUNCTIONS.length} Funciones verificadas al 100%.`
);
