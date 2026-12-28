import type { SportProRole } from '../../types/sportpro';
import type { BulkImportModuleId } from './types';

export const BULK_IMPORT_MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
export const BULK_IMPORT_MAX_ROWS = 5000;

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;
const HTML_TAG_RE = /<[^>]*>/g;
const CONTROL_CHAR_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * Strips control characters, HTML markup, and neutralizes spreadsheet formula injection
 * when a cell starts with =, +, -, @, tab, or carriage return.
 * Note: Signed pure numeric strings like "-12.5" are preserved cleanly if strictly numeric;
 * anything non-numeric or formula-like has leading triggers neutralized.
 */
export function sanitizeImportedCellText(raw: unknown, maxLen = 400): string {
  if (raw === null || raw === undefined) return '';
  let text = String(raw).replace(CONTROL_CHAR_RE, ' ').replace(HTML_TAG_RE, '').trim();
  if (!text) return '';

  // Neutralize spreadsheet formula payloads (e.g. =CMD(...), +cmd, @SUM, -cmd)
  if (FORMULA_PREFIX_RE.test(text)) {
    const strictlyNegativeNumber = /^-\d+(\.\d+)?$/.test(text);
    if (!strictlyNegativeNumber) {
      text = text.replace(/^[=+\-@\t\r]+/, '').trim();
    }
  }

  if (text.length > maxLen) {
    text = text.slice(0, maxLen).trim();
  }
  return text;
}

/**
 * Safe Excel cell output sanitizer so exported templates/reports never execute formulas when opened.
 */
export function sanitizeExcelExportCell(value: unknown): string | number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  const str = String(value ?? '').replace(CONTROL_CHAR_RE, ' ');
  if (!str) return '';
  if (FORMULA_PREFIX_RE.test(str)) {
    return `'${str}`;
  }
  return str.slice(0, 1500);
}

export function normalizeLookupToken(raw: string): string {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function normalizeDniDigits(raw: string): string {
  const digits = String(raw || '').replace(/[^0-9]/g, '');
  return digits.slice(0, 15);
}

export function normalizePhoneValue(raw: string): string {
  const cleaned = sanitizeImportedCellText(raw, 40).replace(/[^\d+\s()-]/g, '').trim();
  return cleaned;
}

export function normalizeEmailValue(raw: string): string {
  return sanitizeImportedCellText(raw, 160).toLowerCase().replace(/\s+/g, '');
}

/**
 * Normalizes flexible date strings (DD/MM/YYYY, YYYY-MM-DD, DD-MM-YYYY, ISO datetime,
 * or Excel numeric serial dates) into YYYY-MM-DD. Returns empty string if unparseable.
 */
export function normalizeDateToISO(raw: unknown): string {
  if (raw === null || raw === undefined || raw === '') return '';
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const y = raw.getFullYear();
    const m = String(raw.getMonth() + 1).padStart(2, '0');
    const d = String(raw.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 1000 && raw < 90000) {
    // Excel 1900 epoch serial date
    const utcDays = Math.floor(raw - 25569);
    const utcMs = utcDays * 86400 * 1000;
    const dt = new Date(utcMs);
    if (!Number.isNaN(dt.getTime())) {
      const y = dt.getUTCFullYear();
      const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
      const d = String(dt.getUTCDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
  }

  const text = sanitizeImportedCellText(raw, 64);
  if (!text) return '';

  // Numeric string representing Excel serial
  if (/^\d{5}$/.test(text)) {
    const serial = Number(text);
    if (serial > 10000 && serial < 70000) {
      return normalizeDateToISO(serial);
    }
  }

  // ISO YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (isValidCalendarDate(y, m, d)) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // LatAm / European DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const dmyMatch = text.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2,4})$/);
  if (dmyMatch) {
    const d = Number(dmyMatch[1]);
    const m = Number(dmyMatch[2]);
    let y = Number(dmyMatch[3]);
    if (y < 100) {
      y = y >= 40 ? 1900 + y : 2000 + y;
    }
    if (isValidCalendarDate(y, m, d)) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  return '';
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

export function sanitizeSafeDocId(raw: string): string {
  return String(raw || '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
}

export function validateBulkFileConstraints(file: { name: string; size: number }): {
  ok: boolean;
  error?: string;
} {
  if (file.size <= 0) {
    return { ok: false, error: 'El archivo seleccionado está vacío.' };
  }
  if (file.size > BULK_IMPORT_MAX_FILE_BYTES) {
    return {
      ok: false,
      error: `El archivo supera el límite permitido de ${Math.round(
        BULK_IMPORT_MAX_FILE_BYTES / (1024 * 1024)
      )} MB.`,
    };
  }
  const lower = file.name.toLowerCase();
  if (
    !lower.endsWith('.xlsx') &&
    !lower.endsWith('.xls') &&
    !lower.endsWith('.csv') &&
    !lower.endsWith('.tsv') &&
    !lower.endsWith('.txt')
  ) {
    return {
      ok: false,
      error: 'Formato no admitido. Subí un archivo .xlsx, .xls o .csv.',
    };
  }
  return { ok: true };
}

const AUTHORIZED_LEADERSHIP_ROLES = new Set<SportProRole>([
  'Superadmin',
  'Presidente',
  'Administrador',
  'Dueño de Gimnasio',
]);

const AUTHORIZED_TECHNICAL_ROLES = new Set<SportProRole>([
  'Profesor',
  'Entrenador',
  'Director Técnico (DT)',
  'Preparador Físico',
]);

const AUTHORIZED_MEDICAL_ROLES = new Set<SportProRole>([
  'Nutricionista',
  'Fisioterapeuta',
]);

/**
 * RBAC check aligned with user specification:
 * Administrators, Directors/Owners, Coordinators, Coaches/Professors, and Clinical Staff
 * who possess create/edit/delete rights (`canEditContent`) on the target domain.
 */
export function canUserRunBulkImport(
  role: SportProRole,
  canEditContent: boolean,
  moduleId?: BulkImportModuleId
): boolean {
  if (role === 'Superadmin') return true;
  if (!canEditContent) return false;
  if (AUTHORIZED_LEADERSHIP_ROLES.has(role)) return true;

  if (AUTHORIZED_TECHNICAL_ROLES.has(role)) {
    const allowedForTech = new Set<BulkImportModuleId>([
      'deportistas',
      'asistencias',
      'disciplinas',
      'categorias',
      'grupos',
      'equipos_convocatorias',
      'scouting',
      'partidos',
      'eventos',
      'calendario',
      'turnos_reservas',
      'ejercicios_planificaciones',
      'instalaciones_inventario',
      'registros_operacionales',
    ]);
    return !moduleId || allowedForTech.has(moduleId);
  }

  if (AUTHORIZED_MEDICAL_ROLES.has(role)) {
    const allowedForMedical = new Set<BulkImportModuleId>([
      'documentacion_pasaporte',
      'asistencias',
      'turnos_reservas',
      'calendario',
      'registros_operacionales',
    ]);
    return !moduleId || allowedForMedical.has(moduleId);
  }

  return false;
}
