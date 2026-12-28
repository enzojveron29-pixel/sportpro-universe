import { normalizeDniDigits, normalizeLookupToken } from './securitySanitizer';
import type {
  BulkImportCatalogSnapshot,
  BulkImportFieldDef,
  BulkImportModuleId,
  EquivalenceRule,
  ResolvedCatalogMatch,
} from './types';

function buildCandidateList(
  catalogType: NonNullable<BulkImportFieldDef['catalogTarget']>,
  catalogs: BulkImportCatalogSnapshot,
  disciplineHintId?: string
): Array<{ id: string; label: string; extra?: string; aliases?: string[] }> {
  switch (catalogType) {
    case 'discipline':
      return catalogs.disciplines.map((d) => ({
        id: d.id,
        label: d.name,
        extra: d.code,
        aliases: [d.name, d.code],
      }));
    case 'category': {
      const list = disciplineHintId
        ? catalogs.categories.filter((c) => c.disciplineId === disciplineHintId)
        : catalogs.categories;
      const pool = list.length > 0 ? list : catalogs.categories;
      return pool.map((c) => {
        const disc = catalogs.disciplines.find((d) => d.id === c.disciplineId);
        return {
          id: c.id,
          label: c.name,
          extra: disc ? `${disc.name} · ${c.code}` : c.code,
          aliases: [c.name, c.code, `${disc?.name || ''} ${c.name}`].filter(Boolean),
        };
      });
    }
    case 'group':
      return catalogs.groups.map((g) => ({
        id: g.id,
        label: g.name,
        extra: `${g.disciplineName} · ${g.categoryName}`,
        aliases: [g.name, `${g.categoryName} ${g.name}`],
      }));
    case 'sede':
      return catalogs.branches.map((b) => ({
        id: b.id,
        label: b.name,
        extra: b.address || (b.isPrimary ? 'Sede Principal' : 'Sucursal'),
        aliases: [b.name],
      }));
    case 'role':
      return catalogs.roleOptions.map((r) => ({
        id: r.code,
        label: r.label,
        extra: r.baseRole,
        aliases: [r.code, r.label, r.baseRole],
      }));
    case 'plan':
      return catalogs.plans.map((p) => ({
        id: p.id,
        label: p.name,
        extra: `ARS$ ${p.monthlyFee}`,
        aliases: [p.id, p.name],
      }));
    case 'person':
      return catalogs.persons.map((p) => {
        const dossier = catalogs.dossiers[p.id];
        return {
          id: p.id,
          label: p.fullName,
          extra: dossier?.dni ? `DNI ${dossier.dni} · ${p.categoryName}` : p.categoryName,
          aliases: [p.fullName, p.legajoCode, dossier?.dni || ''].filter(Boolean),
        };
      });
    default:
      return [];
  }
}

export function resolveCatalogValue(params: {
  rawValue: string;
  field: BulkImportFieldDef;
  moduleId: BulkImportModuleId;
  catalogs: BulkImportCatalogSnapshot;
  equivalences: EquivalenceRule[];
  disciplineHintId?: string;
  personDniHint?: string;
}): ResolvedCatalogMatch | null {
  const catalogType = params.field.catalogTarget;
  if (!catalogType) return null;
  const raw = params.rawValue.trim();
  if (!raw && !(catalogType === 'person' && params.personDniHint)) {
    return null;
  }

  const norm = normalizeLookupToken(raw);
  const candidates = buildCandidateList(
    catalogType,
    params.catalogs,
    params.disciplineHintId
  );

  // Special exact DNI match when matching a person
  if (catalogType === 'person' && params.personDniHint) {
    const cleanDni = normalizeDniDigits(params.personDniHint);
    if (cleanDni) {
      const byDni = params.catalogs.persons.find(
        (p) => normalizeDniDigits(params.catalogs.dossiers[p.id]?.dni || '') === cleanDni
      );
      if (byDni) {
        return {
          fieldKey: params.field.key,
          catalogType,
          rawValue: raw || cleanDni,
          status: 'exact',
          resolvedId: byDni.id,
          resolvedLabel: byDni.fullName,
        };
      }
    }
  }

  // 1. Check saved institutional equivalence rules
  const savedEq = params.equivalences.find(
    (eq) =>
      (eq.moduleId === '*' || eq.moduleId === params.moduleId) &&
      (eq.targetField === params.field.key || eq.targetField === catalogType) &&
      eq.sourceValueNormalized === norm
  );
  if (savedEq) {
    const stillExists = candidates.find((c) => c.id === savedEq.targetEntityId);
    if (stillExists) {
      return {
        fieldKey: params.field.key,
        catalogType,
        rawValue: raw,
        status: 'equivalence',
        resolvedId: stillExists.id,
        resolvedLabel: stillExists.label,
      };
    }
  }

  // 2. Exact case-insensitive match on label or primary alias
  const exactMatches = candidates.filter((c) =>
    (c.aliases || [c.label]).some((a) => a.trim().toLowerCase() === raw.toLowerCase())
  );
  if (exactMatches.length === 1) {
    return {
      fieldKey: params.field.key,
      catalogType,
      rawValue: raw,
      status: 'exact',
      resolvedId: exactMatches[0].id,
      resolvedLabel: exactMatches[0].label,
    };
  }
  if (exactMatches.length > 1) {
    return {
      fieldKey: params.field.key,
      catalogType,
      rawValue: raw,
      status: 'ambiguous',
      candidates: exactMatches.slice(0, 8).map(({ id, label, extra }) => ({ id, label, extra })),
    };
  }

  // 3. Normalized match (accent/punctuation insensitive)
  const normalizedMatches = candidates.filter((c) =>
    (c.aliases || [c.label]).some((a) => normalizeLookupToken(a) === norm)
  );
  if (normalizedMatches.length === 1) {
    return {
      fieldKey: params.field.key,
      catalogType,
      rawValue: raw,
      status: 'normalized',
      resolvedId: normalizedMatches[0].id,
      resolvedLabel: normalizedMatches[0].label,
    };
  }
  if (normalizedMatches.length > 1) {
    return {
      fieldKey: params.field.key,
      catalogType,
      rawValue: raw,
      status: 'ambiguous',
      candidates: normalizedMatches.slice(0, 8).map(({ id, label, extra }) => ({ id, label, extra })),
    };
  }

  // 4. Fuzzy substring / token overlap suggestions
  const fuzzyMatches = candidates.filter((c) => {
    const labelNorm = normalizeLookupToken(c.label);
    if (!labelNorm || !norm) return false;
    if (labelNorm.includes(norm) || norm.includes(labelNorm)) return true;
    const tokens = norm.split(' ').filter((t) => t.length >= 2);
    return tokens.some((t) => labelNorm.includes(t));
  });

  if (fuzzyMatches.length === 1 && norm.length >= 3) {
    // Only auto-match if clearly singular and strongly overlapping; otherwise prompt user
    const labelNorm = normalizeLookupToken(fuzzyMatches[0].label);
    if (labelNorm.startsWith(norm) || norm.startsWith(labelNorm)) {
      return {
        fieldKey: params.field.key,
        catalogType,
        rawValue: raw,
        status: 'normalized',
        resolvedId: fuzzyMatches[0].id,
        resolvedLabel: fuzzyMatches[0].label,
      };
    }
  }

  if (fuzzyMatches.length >= 1) {
    return {
      fieldKey: params.field.key,
      catalogType,
      rawValue: raw,
      status: 'ambiguous',
      candidates: fuzzyMatches.slice(0, 8).map(({ id, label, extra }) => ({ id, label, extra })),
    };
  }

  // 5. Completely unmatched: offer full catalog list so user can pick an equivalence without creating orphan catalogs
  return {
    fieldKey: params.field.key,
    catalogType,
    rawValue: raw,
    status: 'unmatched',
    candidates: candidates.slice(0, 20).map(({ id, label, extra }) => ({ id, label, extra })),
  };
}
