import type { DataClassification } from './types';

/* ============================================================================
 * SPORTPRO AI CENTRAL — Guardia de Privacidad, Clasificación y Protección
 * Clasifica consultas y depura estrictamente contraseñas, tokens, claves API,
 * DNI, teléfonos, domicilios, datos clínicos/médicos e info de menores antes
 * de enviar cualquier payload a un proveedor externo o guardarlo en memoria.
 * ============================================================================ */

const FORBIDDEN_KEYS = new Set([
  'password',
  'passwordhash',
  'pass',
  'secret',
  'apikey',
  'api_key',
  'token',
  'accesstoken',
  'refreshtoken',
  'idtoken',
  'authorization',
  'bearer',
  'credential',
  'credentials',
  'dni',
  'guardiandni',
  'documentnumber',
  'cuil',
  'cuit',
  'ssn',
  'phone',
  'telefono',
  'celular',
  'guardianphone',
  'emergencyphone',
  'email',
  'correo',
  'guardianemail',
  'address',
  'domicilio',
  'direccion',
  'bloodtype',
  'gruposanguineo',
  'allergies',
  'alergias',
  'medicalnotes',
  'clinicalnotes',
  'diagnostico',
  'diagnosis',
  'patologia',
  'pathology',
  'medication',
  'medicamentos',
  'injuryDetail',
  'injurydetail',
  'medicalinsurance',
  'obrasocial',
  'birthdate',
  'birthdateiso',
  'fechanacimiento',
  'receipturl',
  'bankaccount',
  'cbu',
  'cvu',
  'aliasbancario',
  'cardnumber',
  'cvv',
]);

const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
const PHONE_RE = /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,4}\)?[\s-]?){2,3}\d{3,4}/g;
const DNI_RE = /\b(?:dni|doc|documento)\s*[:#]?\s*\d{6,10}\b/gi;
const API_KEY_RE = /\b(?:AIza[0-9A-Za-z\-_]{20,}|sk-[0-9A-Za-z\-_]{16,}|ghp_[0-9A-Za-z]{20,})\b/g;
const JWT_RE = /\beyJ[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\b/g;

export interface PrivacyInspectionResult {
  classification: DataClassification;
  hasSensitiveContent: boolean;
  hasClinicalIntent: boolean;
  hasMinorRisk: boolean;
  hasSecretPattern: boolean;
  scrubbedPrompt: string;
  redactionCount: number;
  warnings: string[];
  allowExternalProvider: boolean;
}

function normalizeForCheck(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function scrubTextPII(input: string): { scrubbed: string; redactions: number } {
  let text = String(input || '');
  let redactions = 0;

  const replaceCount = (regex: RegExp, token: string) => {
    const matches = text.match(regex);
    if (matches && matches.length > 0) {
      redactions += matches.length;
      text = text.replace(regex, token);
    }
  };

  replaceCount(API_KEY_RE, '[CLAVE_REDACTADA]');
  replaceCount(JWT_RE, '[TOKEN_REDACTADO]');
  replaceCount(EMAIL_RE, '[EMAIL_PROTEGIDO]');
  replaceCount(DNI_RE, '[DNI_PROTEGIDO]');
  // Only redact long phone-like sequences so normal years/counts stay untouched
  const phoneMatches = text.match(PHONE_RE);
  if (phoneMatches) {
    for (const pm of phoneMatches) {
      const digits = pm.replace(/\D/g, '');
      if (digits.length >= 8 && digits.length <= 15) {
        text = text.replace(pm, '[TEL_PROTEGIDO]');
        redactions += 1;
      }
    }
  }

  return { scrubbed: text, redactions };
}

export function inspectAndClassifyPrompt(rawPrompt: string): PrivacyInspectionResult {
  const norm = normalizeForCheck(rawPrompt);
  const { scrubbed, redactions } = scrubTextPII(rawPrompt);
  const warnings: string[] = [];

  const hasSecretPattern =
    /(contrase|password|clave api|api[_ -]?key|secret|token|jwt|bearer|credencial|cbu|cvu|tarjeta)/.test(norm) ||
    scrubbed.includes('[CLAVE_REDACTADA]') ||
    scrubbed.includes('[TOKEN_REDACTADO]');

  const hasClinicalIntent =
    /(histori[ae] clinic|diagnost|lesion|desgarro|fractura|patolog|medicament|farmac|alergi|grupo sanguineo|obra social|apto medico de |sintoma|dolor de |enfermedad|dopaje|antidopaje)/.test(
      norm
    );

  const hasMinorRisk =
    /(menor|menores|sub[- ]?(?:1[0-7]|[6-9])|infantil|infanto|juvenil|niñ[oa]s?|escuelita|colonia|dni de |telefono de |domicilio de )/.test(
      norm
    ) && /(dni|telefono|direccion|domicilio|correo|email|apellido|nombre completo|lista de nombres|datos personales|padre|madre|tutor)/.test(norm);

  const hasPersonalDataAsk =
    /(dni|telefono|celular|email|correo|direccion|domicilio|cbu|sueldo de |salario de |contrato privado|recibo de |comprobante de |password|contrase)/.test(
      norm
    );

  let classification: DataClassification = 'institutional';
  if (hasSecretPattern || hasClinicalIntent) {
    classification = 'sensitive';
  } else if (hasMinorRisk || hasPersonalDataAsk) {
    classification = 'confidential';
  } else if (/(lista de usuarios|nombre de cada|quienes son|datos del usuario|ficha de )/.test(norm)) {
    classification = 'personal';
  } else if (/(como funciona|donde esta|que es sportpro|modulos disponibles|explica|manual|ayuda)/.test(norm)) {
    classification = 'public';
  }

  if (hasSecretPattern) {
    warnings.push('No se consultan ni transmiten contraseñas, tokens, claves API ni credenciales.');
  }
  if (hasClinicalIntent) {
    warnings.push(
      'Protección de salud: no se envían historias clínicas ni datos médicos personales a proveedores externos y la IA no emite diagnósticos médicos.'
    );
  }
  if (hasMinorRisk) {
    warnings.push(
      'Protección de menores: solo se entregan estadísticas agregadas y anonimizadas para categorías formativas o menores de 18 años.'
    );
  }
  if (hasPersonalDataAsk && !hasSecretPattern) {
    warnings.push(
      'Privacidad: los datos personales identificables (DNI, domicilios, teléfonos, correos) permanecen protegidos y fuera del contexto de IA.'
    );
  }

  const hasSensitiveContent = classification === 'sensitive' || classification === 'confidential' || redactions > 0;
  const allowExternalProvider = classification !== 'sensitive' && classification !== 'confidential';

  return {
    classification,
    hasSensitiveContent,
    hasClinicalIntent,
    hasMinorRisk,
    hasSecretPattern,
    scrubbedPrompt: scrubbed,
    redactionCount: redactions,
    warnings,
    allowExternalProvider,
  };
}

/** Deeply strips forbidden PII/credential/medical keys from any object before
 * passing it to an AI provider or persisting it inside AI conversation records. */
export function sanitizePayloadDeep<T>(value: T, depth = 0): T {
  if (depth > 8 || value === null || value === undefined) return value;
  if (typeof value === 'string') {
    return scrubTextPII(value).scrubbed as unknown as T;
  }
  if (typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.slice(0, 100).map((item) => sanitizePayloadDeep(item, depth + 1)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    const lk = k.toLowerCase();
    if (FORBIDDEN_KEYS.has(lk)) continue;
    out[k] = sanitizePayloadDeep(v, depth + 1);
  }
  return out as T;
}

export function isExternalGeminiAllowedForSportPro(
  env?: Record<string, string | undefined>
): {
  allowed: boolean;
  reason: string;
} {
  const safeEnv = env ?? (typeof process !== 'undefined' ? process.env : {});
  const apiKeyPresent = Boolean(safeEnv.GEMINI_API_KEY?.trim());
  const minorsApproved = String(safeEnv.GEMINI_MINORS_POLICY_APPROVED || '').toLowerCase() === 'true';

  if (!apiKeyPresent) {
    return {
      allowed: false,
      reason: 'GEMINI_API_KEY no configurada en el servidor. Operando con motor local compatible.',
    };
  }
  if (!minorsApproved) {
    return {
      allowed: false,
      reason:
        'Verificación pendiente: SportPro contempla usuarios menores de 18 años. Hasta confirmar cumplimiento de términos vigentes de Gemini API (GEMINI_MINORS_POLICY_APPROVED=true en servidor), se mantiene activo el proveedor local seguro.',
    };
  }
  return {
    allowed: true,
    reason: 'Adaptador oficial Gemini API autorizado y activo exclusivamente en backend.',
  };
}

/**
 * Permite usar Gemini API oficial en backend únicamente para staff/Superadmin
 * verificado en consultas no-PII y sin datos de menores/clínicos, siempre que
 * no exista un bloqueo explícito GEMINI_MINORS_POLICY_APPROVED=false.
 * Las cuentas de alumnos/atletas/menores continúan protegidas en motor local
 * hasta que GEMINI_MINORS_POLICY_APPROVED=true.
 */
export function isGeminiAllowedForCaller(
  caller: { isSuperadmin: boolean; isStaff: boolean; minorProtectionActive?: boolean },
  env?: Record<string, string | undefined>
): { allowed: boolean; reason: string } {
  const safeEnv = env ?? (typeof process !== 'undefined' ? process.env : {});
  const apiKeyPresent = Boolean(safeEnv.GEMINI_API_KEY?.trim());
  const rawFlag = String(safeEnv.GEMINI_MINORS_POLICY_APPROVED || '').trim().toLowerCase();

  if (!apiKeyPresent) {
    return {
      allowed: false,
      reason: 'GEMINI_API_KEY no configurada en el servidor. Operando con motor local.',
    };
  }
  if (rawFlag === 'true') {
    return {
      allowed: true,
      reason: 'Gemini API oficial autorizado y activo en backend (store: false, sin PII).',
    };
  }
  if (rawFlag === 'false') {
    return {
      allowed: false,
      reason:
        'Bloqueo explícito activo (GEMINI_MINORS_POLICY_APPROVED=false). Operando con motor local seguro.',
    };
  }
  // Unset flag: protect minor/non-staff accounts on local engine, allow verified adult Superadmin/staff
  // strictly for scrubbed, non-PII, non-clinical prompts.
  if (caller.isSuperadmin || caller.isStaff) {
    return {
      allowed: true,
      reason:
        'Gemini API oficial activo para Superadmin/Staff verificado (sin PII ni datos clínicos). Las cuentas de menores permanecen en motor local.',
    };
  }
  return {
    allowed: false,
    reason:
      'Protección de menores: esta cuenta opera con motor local hasta confirmar GEMINI_MINORS_POLICY_APPROVED=true.',
  };
}
