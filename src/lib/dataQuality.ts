import type { ModuleItem } from '../types/sportpro';

export type QualityIssueKind = 'incompleto' | 'fecha' | 'duplicado';
export interface QualityIssue {
  id: string;
  item: ModuleItem;
  kind: QualityIssueKind;
  description: string;
}

const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().trim().replace(/\s+/g, ' ');

function validDate(value: string) {
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return false;
  const isoDay = value.match(/^(\d{4}-\d{2}-\d{2})(?:$|T)/)?.[1];
  return !isoDay || new Date(parsed).toISOString().slice(0, 10) === isoDay;
}

// Only checks operational records supplied by the caller. A duplicate is a
// suggestion for review, never an automatic merge.
export function inspectRecordQuality(items: ModuleItem[]): QualityIssue[] {
  const issues: QualityIssue[] = [];
  const groups = new Map<string, ModuleItem[]>();
  const add = (item: ModuleItem, kind: QualityIssueKind, description: string) =>
    issues.push({ id: `${item.id}:${kind}`, item, kind, description });
  for (const item of items) {
    const missing = [!item.title?.trim() && 'título', !item.status?.trim() && 'estado'].filter(Boolean);
    if (missing.length) add(item, 'incompleto', `Falta: ${missing.join(', ')}.`);
    const invalid = [
      item.createdAt && !validDate(item.createdAt) && 'creación',
      item.updatedAt && !validDate(item.updatedAt) && 'actualización',
      item.dateStr && !validDate(item.dateStr) && 'fecha del registro',
    ].filter(Boolean);
    if (invalid.length) add(item, 'fecha', `Revisar ${invalid.join(', ')}: fecha no reconocida.`);
    else if (item.createdAt && item.updatedAt && Date.parse(item.updatedAt) < Date.parse(item.createdAt)) {
      add(item, 'fecha', 'La actualización figura antes de la creación.');
    }
    if (item.title?.trim()) {
      const key = [item.moduleId, normalize(item.title), normalize(item.category || ''), (item.dateStr || '').trim()].join('|');
      groups.set(key, [...(groups.get(key) || []), item]);
    }
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    for (const item of group) add(item, 'duplicado', `Hay ${group.length} registros con el mismo título, categoría y fecha en este módulo.`);
  }
  return issues;
}

export function csvCell(value: string) {
  // Keep spreadsheet applications from interpreting user text as a formula.
  const safe = /^[\s]*[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}
