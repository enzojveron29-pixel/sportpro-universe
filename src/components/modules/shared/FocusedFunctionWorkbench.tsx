import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Layers,
  Lock,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { SYSTEM_AREAS, SYSTEM_MODULES } from '../../../data/catalog';
import { useSportPro } from '../../../context/SportProContext';
import {
  FUNCTIONS_BY_MODULE_ID,
  NormalizedModuleFunction,
} from '../../../lib/platformCatalogExplorer';
import { isFunctionAllowedForActivity } from '../../../lib/roleCapabilityMatrix';
import { HelpInfoButton } from '../../help/HelpInfoButton';
import { CrudBulkActionsBar } from '../../shared/CrudBulkActionsBar';
import { UniversalExportButton } from '../../shared/UniversalExportButton';
import { formatARS, useScopedState } from '../domains/domainUtils';
import type { ModuleAccentTheme } from './DomainTemplateViews';
import {
  ModernEmptyState,
  ModernSegmentedTabs,
  ModernWorkspaceHeader,
} from './ModernFunctionKit';

export type FunctionTemplateArchetype =
  | 'calculator_studio'
  | 'verification_checklist'
  | 'ledger_ars'
  | 'schedule_timeline'
  | 'workflow_kanban'
  | 'clinical_wellness_log'
  | 'matrix_evaluator'
  | 'audit_register';

export interface FunctionTemplateBlueprint {
  archetype: FunctionTemplateArchetype;
  archetypeLabel: string;
  accent: ModuleAccentTheme;
  primaryFieldLabel: string;
  secondaryFieldLabel: string;
  metricFieldLabel: string;
  metricUnit: string;
  defaultMetric: number;
  calcA?: { label: string; defaultVal: number; unit: string };
  calcB?: { label: string; defaultVal: number; unit: string };
  calcFormulaLabel?: string;
  presets: string[];
  steps: string[];
  statuses: [string, string, string];
  matrixSectors: string[];
}

interface FunctionExecutionRow {
  id: string;
  subject: string;
  detail: string;
  value: number;
  status: string;
  sector?: string;
  completedSteps: string[];
  roleAuthor: string;
  createdAt: string;
}

const ALL_ARCHETYPES: FunctionTemplateArchetype[] = [
  'calculator_studio',
  'verification_checklist',
  'ledger_ars',
  'schedule_timeline',
  'workflow_kanban',
  'clinical_wellness_log',
  'matrix_evaluator',
  'audit_register',
];

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function extractCorePhrase(title: string): string {
  const cleaned = title
    .replace(/\([^)]*\)/g, '')
    .split(/[:\-–·,]/)[0]
    .trim();
  const words = cleaned.split(/\s+/).slice(0, 4).join(' ');
  return words || 'Registro Operativo';
}

export function resolveFunctionTemplateBlueprint(
  fn: NormalizedModuleFunction
): FunctionTemplateBlueprint {
  const haystack = `${fn.title} ${fn.description} ${fn.categoryTitle} ${fn.stageLabel}`.toLowerCase();
  const hash = stableHash(`${fn.code}_${fn.id}`);
  const hashOffset = hash % ALL_ARCHETYPES.length;

  let archetype: FunctionTemplateArchetype;

  if (
    fn.requiresClinicalRestriction ||
    /(salud|m[eé]dic|cl[ií]nic|apto|lesi[oó]n|rehab|kinesio|nutri|alergia|psico|bienestar|sue[ñn]o|hidrat|antropo|ergometr|podolog|odontolog|cardio|dolor)/i.test(
      haystack
    )
  ) {
    archetype = 'clinical_wellness_log';
  } else if (
    /(ars\$|cuota|cobro|pago|factur|arancel|presupuest|beca|descuento|compulsa|vianda|tarifa|precio|saldo|caja|venta|recaudaci[oó]n|canje|patrocinio|canon|alquiler|cr[eé]dito)/i.test(
      haystack
    )
  ) {
    archetype = 'ledger_ars';
  } else if (
    /(c[aá]lcul|1rm|pace|ritmo|zona|carga|rpe|ratio|acwr|km|puntaje|promedio|porcentaje|imc|nps|m[eé]trica|f[oó]rmula|rendimiento|telemetr|vuelta)/i.test(
      haystack
    )
  ) {
    archetype = 'calculator_studio';
  } else if (
    /(checklist|verificaci[oó]n|habilitaci[oó]n|seguridad|emergencia|sos|retiro|autorizaci[oó]n|consentimiento|protocolo|lluvia|botiqu[ií]n|induccion|inducci[oó]n|inspecci[oó]n|casco|epi)/i.test(
      haystack
    )
  ) {
    archetype = 'verification_checklist';
  } else if (
    /(agenda|turno|horario|calendario|fecha|citaci[oó]n|convocatoria|partido|torneo|fixture|llegada|viaje|gira|clase|carril|tanda|temporizador|cron[oó]metro)/i.test(
      haystack
    )
  ) {
    archetype = 'schedule_timeline';
  } else if (
    /(evalua|r[uú]brica|scouting|mapa|muro|sector|cancha|vestuario|locker|aparato|matriz|calificaci[oó]n|grado|nivel|tiro|zona)/i.test(
      haystack
    )
  ) {
    archetype = 'matrix_evaluator';
  } else if (
    /(solicitud|tr[aá]mite|cambio|baja|aprobaci[oó]n|pase|inscripci[oó]n|reserva|asignaci[oó]n|reclamo|buz[oó]n|voto|alta|renovaci[oó]n|soporte)/i.test(
      haystack
    )
  ) {
    archetype = 'workflow_kanban';
  } else {
    archetype = ALL_ARCHETYPES[hashOffset];
  }

  const siblings = FUNCTIONS_BY_MODULE_ID[fn.hostModuleId] ?? [];
  const siblingIdx = siblings.findIndex((s) => s.code === fn.code);
  if (siblings.length > 1 && siblingIdx > 0) {
    const prevFn = siblings[siblingIdx - 1];
    const currWord = extractCorePhrase(fn.title).toLowerCase();
    const prevWord = extractCorePhrase(prevFn.title).toLowerCase();
    if (
      archetype !== 'clinical_wellness_log' &&
      archetype !== 'ledger_ars' &&
      currWord !== prevWord &&
      siblingIdx % 2 === 1
    ) {
      const siblingSafePool: FunctionTemplateArchetype[] = [
        'workflow_kanban',
        'schedule_timeline',
        'verification_checklist',
        'matrix_evaluator',
        'calculator_studio',
        'audit_register',
      ];
      const alt = siblingSafePool[(siblingIdx + hashOffset) % siblingSafePool.length];
      if (alt !== archetype) {
        archetype = alt;
      }
    }
  }

  const core = extractCorePhrase(fn.title);

  const governanceSteps: string[] = [];
  if (fn.requiresClinicalRestriction) {
    governanceSteps.push('Validar confidencialidad clínica y resguardo de datos sensibles');
  }
  if (fn.requiresMinorConsent) {
    governanceSteps.push('Confirmar consentimiento parental / adulto responsable vigente');
  }
  if (fn.requiresLeadershipApproval) {
    governanceSteps.push('Requiere visto bueno de Coordinación / Dirección');
  }

  const buildSteps = (step1: string, fallbackStep2: string, step3: string): string[] => {
    const merged = [step1, ...governanceSteps, fallbackStep2, step3];
    return Array.from(new Set(merged)).slice(0, 3);
  };

  switch (archetype) {
    case 'calculator_studio':
      return {
        archetype,
        archetypeLabel: 'Estudio de Cálculo & Métricas',
        accent: 'emerald',
        primaryFieldLabel: `Referencia de ${core}`,
        secondaryFieldLabel: 'Parámetros / Observación técnica',
        metricFieldLabel: 'Resultado Calculado',
        metricUnit: haystack.includes('km') ? 'km' : haystack.includes('kg') || haystack.includes('rm') ? 'kg' : 'pts',
        defaultMetric: 75,
        calcA: {
          label: haystack.includes('kg') || haystack.includes('rm') ? 'Carga / Base (kg)' : 'Valor Base (A)',
          defaultVal: 60,
          unit: haystack.includes('kg') || haystack.includes('rm') ? 'kg' : 'u',
        },
        calcB: {
          label: haystack.includes('kg') || haystack.includes('rm') ? 'Repeticiones / Factor' : 'Multiplicador / Reps (B)',
          defaultVal: 8,
          unit: 'x',
        },
        calcFormulaLabel: `Proyección ${core} (Epley / Escala)`,
        presets: [
          `Cálculo base: ${core}`,
          `Comparativa semanal (${core})`,
          `Ajuste de umbral / objetivo`,
          `Validación de marca personal`,
        ],
        steps: buildSteps(
          `Datos reales verificados para ${core}`,
          'Parámetros de referencia calibrados',
          'Resultado archivado en bitácora del módulo'
        ),
        statuses: ['Calibrado', 'En Prueba', 'Actualizar'],
        matrixSectors: ['Zona Base', 'Zona Media', 'Zona Umbral', 'Pico Máximo', 'Recuperación', 'Control'],
      };

    case 'ledger_ars':
      return {
        archetype,
        archetypeLabel: 'Planilla Financiera ARS$ & Comprobantes',
        accent: 'sky',
        primaryFieldLabel: `Concepto ARS$ — ${core}`,
        secondaryFieldLabel: 'Medio / Comprobante / Beneficiario',
        metricFieldLabel: 'Importe Neto (ARS$)',
        metricUnit: 'ARS',
        defaultMetric: 28000,
        calcA: { label: 'Importe Bruto (ARS$)', defaultVal: 32000, unit: 'ARS$' },
        calcB: { label: 'Bonificación / Descuento (%)', defaultVal: 15, unit: '%' },
        calcFormulaLabel: 'Cálculo Neto en Pesos Argentinos (ARS$)',
        presets: [
          `Movimiento ARS$ · ${core}`,
          'Transferencia / Alias verificado',
          'Aplicación de bonificación',
          'Cierre / Comprobante emitido',
        ],
        steps: buildSteps(
          'Comprobante o referencia ARS$ adjuntada',
          'Descuento o arancel vigente validado',
          'Imputación verificada sin diferencias'
        ),
        statuses: ['Aprobado / Pago', 'En Revisión', 'Pendiente'],
        matrixSectors: ['Cuota Mensual', 'Inscripción', 'Beca / Desc.', 'Arancel Torneo', 'Buffet / Vianda', 'Reintegro'],
      };

    case 'clinical_wellness_log':
      return {
        archetype,
        archetypeLabel: 'Bitácora de Bienestar & Resguardo Clínico',
        accent: 'rose',
        primaryFieldLabel: `Registro ${core}`,
        secondaryFieldLabel: 'Observación / Evolución (No diagnóstico)',
        metricFieldLabel: 'Índice / Escala (1–10)',
        metricUnit: '/10',
        defaultMetric: 8,
        presets: [
          `Chequeo ${core}`,
          'Carga moderada recomendada',
          'Control de aptitud / vigencia',
          'Seguimiento semanal',
        ],
        steps: buildSteps(
          'Información protegida — uso orientativo',
          'Autocontrol físico o aptitud registrada',
          'Derivación o aviso a profesional si corresponde'
        ),
        statuses: ['Apto / Estable', 'Seguimiento', 'Restricción Activa'],
        matrixSectors: ['Energía', 'Sueño', 'Hidratación', 'Movilidad', 'Carga Muscular', 'Apto Vigente'],
      };

    case 'verification_checklist':
      return {
        archetype,
        archetypeLabel: 'Protocolo de Verificación & Seguridad',
        accent: 'amber',
        primaryFieldLabel: `Ítem de Control — ${core}`,
        secondaryFieldLabel: 'Responsable / Evidencia / N° Documento',
        metricFieldLabel: 'Cumplimiento (%)',
        metricUnit: '%',
        defaultMetric: 100,
        presets: [
          `Inspección ${core}`,
          'Verificación de identidad / permiso',
          'Control de seguridad previo',
          'Cierre conforme a reglamento',
        ],
        steps: buildSteps(
          `Paso 1: Inspección inicial de ${core}`,
          'Paso 2: Validación documental y normativa',
          'Paso 3: Firma / confirmación operativa completada'
        ),
        statuses: ['Verificado OK', 'En Revisión', 'Observado'],
        matrixSectors: ['Acceso / QR', 'Seguridad', 'Documentación', 'Menores / SOS', 'Equipamiento', 'Cierre'],
      };

    case 'schedule_timeline':
      return {
        archetype,
        archetypeLabel: 'Agenda Cronológica & Turnos',
        accent: 'indigo',
        primaryFieldLabel: `Turno / Bloque — ${core}`,
        secondaryFieldLabel: 'Día, Franja Horaria & Sede',
        metricFieldLabel: 'Duración (min)',
        metricUnit: 'min',
        defaultMetric: 60,
        presets: [
          `Turno Mañana · ${core}`,
          `Bloque Tarde · ${core}`,
          'Aviso / Reprogramación',
          'Asistencia confirmada',
        ],
        steps: buildSteps(
          'Horario y sede confirmados sin superposición',
          'Cupo y responsable de turno asignados',
          'Notificación enviada a participantes'
        ),
        statuses: ['Confirmado', 'En Curso', 'Reprogramado'],
        matrixSectors: ['08:00–11:00', '11:00–14:00', '14:00–17:00', '17:00–20:00', '20:00–22:30', 'Fin de Semana'],
      };

    case 'matrix_evaluator':
      return {
        archetype,
        archetypeLabel: 'Evaluador por Sectores & Rúbrica',
        accent: 'teal',
        primaryFieldLabel: `Sujeto / Sector — ${core}`,
        secondaryFieldLabel: 'Criterio técnico evaluado',
        metricFieldLabel: 'Puntaje Rúbrica (1–10)',
        metricUnit: 'pts',
        defaultMetric: 8,
        presets: [
          `Evaluación ${core}`,
          'Observación de campo / técnica',
          'Nivelación / Asignación de grupo',
          'Plan de mejora próximo ciclo',
        ],
        steps: buildSteps(
          'Criterio de rúbrica seleccionado',
          'Escala cuantitativa y cualitativa aplicada',
          'Devolución clara registrada'
        ),
        statuses: ['Logrado', 'En Desarrollo', 'Refuerzo'],
        matrixSectors: [
          'Técnica Base',
          'Táctica / Rol',
          'Capacidad Física',
          'Actitud / Hábitos',
          'Seguridad',
          'Proyección',
        ],
      };

    case 'workflow_kanban':
      return {
        archetype,
        archetypeLabel: 'Tablero de Gestión por Etapas (Kanban)',
        accent: 'violet',
        primaryFieldLabel: `Caso / Solicitud — ${core}`,
        secondaryFieldLabel: 'Solicitante / Referencia / Canal',
        metricFieldLabel: 'Prioridad (1–5)',
        metricUnit: 'prio',
        defaultMetric: 2,
        presets: [
          `Nueva gestión: ${core}`,
          'Seguimiento en mesa operativa',
          'Documentación recibida',
          'Resolución notificada',
        ],
        steps: buildSteps(
          'Solicitud completa con datos mínimos',
          'Etapa de gestión asignada al equipo',
          'Estado actualizado y visible para interesados'
        ),
        statuses: ['Pendiente', 'En Gestión', 'Resuelto'],
        matrixSectors: ['Ingreso', 'Validación', 'Aprobación', 'Ejecución', 'Entrega', 'Archivo'],
      };

    case 'audit_register':
    default:
      return {
        archetype: 'audit_register',
        archetypeLabel: 'Registro Maestro & Trazabilidad',
        accent: 'cyan',
        primaryFieldLabel: `Elemento — ${core}`,
        secondaryFieldLabel: 'Trazabilidad / Ubicación / Nota',
        metricFieldLabel: 'Cantidad / Índice',
        metricUnit: 'u',
        defaultMetric: 1,
        presets: [
          `Registro ${core}`,
          'Actualización de inventario / padrón',
          'Respaldo y control cruzado',
          'Cierre de período',
        ],
        steps: buildSteps(
          'Código y descripción completos',
          'Trazabilidad de operador verificada',
          'Respaldo verificado en historial'
        ),
        statuses: ['Vigente', 'En Revisión', 'Archivado'],
        matrixSectors: ['Principal', 'Anexo', 'Depósito', 'Digital', 'Archivo', 'Histórico'],
      };
  }
}

const ACCENT_UI: Record<
  ModuleAccentTheme,
  { text: string; btn: string; bar: string; border: string; softBg: string }
> = {
  rose: {
    text: 'text-rose-600 dark:text-rose-400',
    btn: 'bg-rose-600 hover:bg-rose-700 text-white',
    bar: 'bg-rose-500',
    border: 'border-rose-500/35',
    softBg: 'bg-rose-500/10',
  },
  emerald: {
    text: 'text-emerald-600 dark:text-emerald-400',
    btn: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    bar: 'bg-emerald-500',
    border: 'border-emerald-500/35',
    softBg: 'bg-emerald-500/10',
  },
  sky: {
    text: 'text-sky-600 dark:text-sky-400',
    btn: 'bg-sky-600 hover:bg-sky-700 text-white',
    bar: 'bg-sky-500',
    border: 'border-sky-500/35',
    softBg: 'bg-sky-500/10',
  },
  amber: {
    text: 'text-amber-600 dark:text-amber-400',
    btn: 'bg-amber-600 hover:bg-amber-700 text-white',
    bar: 'bg-amber-500',
    border: 'border-amber-500/35',
    softBg: 'bg-amber-500/10',
  },
  violet: {
    text: 'text-violet-600 dark:text-violet-400',
    btn: 'bg-violet-600 hover:bg-violet-700 text-white',
    bar: 'bg-violet-500',
    border: 'border-violet-500/35',
    softBg: 'bg-violet-500/10',
  },
  cyan: {
    text: 'text-cyan-600 dark:text-cyan-400',
    btn: 'bg-cyan-600 hover:bg-cyan-700 text-white',
    bar: 'bg-cyan-500',
    border: 'border-cyan-500/35',
    softBg: 'bg-cyan-500/10',
  },
  indigo: {
    text: 'text-indigo-600 dark:text-indigo-400',
    btn: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    bar: 'bg-indigo-500',
    border: 'border-indigo-500/35',
    softBg: 'bg-indigo-500/10',
  },
  teal: {
    text: 'text-teal-600 dark:text-teal-400',
    btn: 'bg-teal-600 hover:bg-teal-700 text-white',
    bar: 'bg-teal-500',
    border: 'border-teal-500/35',
    softBg: 'bg-teal-500/10',
  },
};

export const FocusedFunctionWorkbench: React.FC<{
  fn: NormalizedModuleFunction;
}> = ({ fn }) => {
  const {
    activeInstitution,
    effectiveRole,
    canEditContent,
    simulatedRole,
    activeMembership,
    clearModuleHandoff,
    navigateWithContext,
  } = useSportPro();

  const mod = useMemo(
    () => SYSTEM_MODULES.find((m) => m.id === fn.hostModuleId),
    [fn.hostModuleId]
  );
  const area = useMemo(
    () => (mod ? SYSTEM_AREAS.find((a) => a.id === mod.areaId) : undefined),
    [mod]
  );

  const permittedSiblings = useMemo(() => {
    const raw = FUNCTIONS_BY_MODULE_ID[fn.hostModuleId] ?? [];
    return raw.filter((sib) =>
      isFunctionAllowedForActivity(sib, {
        baseRole: effectiveRole,
        ax02RoleCode: simulatedRole ? undefined : activeMembership?.ax02RoleCode,
        roleLabel: simulatedRole ? undefined : activeMembership?.roleLabel,
      })
    );
  }, [
    fn.hostModuleId,
    effectiveRole,
    simulatedRole,
    activeMembership?.ax02RoleCode,
    activeMembership?.roleLabel,
  ]);

  const blueprint = useMemo(() => resolveFunctionTemplateBlueprint(fn), [fn]);
  const accent = ACCENT_UI[blueprint.accent];

  const [rows, setRows] = useScopedState<FunctionExecutionRow[]>(
    `sp_fn_exec_${fn.id}_${activeInstitution.id}`,
    []
  );

  const [subject, setSubject] = useState('');
  const [detail, setDetail] = useState('');
  const [metricVal, setMetricVal] = useState<number>(blueprint.defaultMetric);
  const [statusVal, setStatusVal] = useState<string>(blueprint.statuses[0]);
  const [selectedSector, setSelectedSector] = useState<string>(blueprint.matrixSectors[0]);
  const [checkedSteps, setCheckedSteps] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [siblingSearch, setSiblingSearch] = useState('');
  const [composerOpen, setComposerOpen] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    setEditingId(null);
    setSelectedIds([]);
  }, [fn.id]);

  // Dynamic per-function calculator / ARS$ inputs
  const [calcInputA, setCalcInputA] = useState<number>(blueprint.calcA?.defaultVal ?? 60);
  const [calcInputB, setCalcInputB] = useState<number>(blueprint.calcB?.defaultVal ?? 10);

  const computedCalcValue = useMemo(() => {
    if (blueprint.archetype === 'ledger_ars') {
      const discount = Math.round((calcInputA * Math.max(0, Math.min(100, calcInputB))) / 100);
      return Math.max(0, calcInputA - discount);
    }
    if (blueprint.archetype === 'calculator_studio') {
      if (blueprint.metricUnit === 'kg') {
        return calcInputB <= 1 ? Math.round(calcInputA) : Math.round(calcInputA * (1 + calcInputB / 30));
      }
      return Math.round(calcInputA * (1 + calcInputB / 20));
    }
    return calcInputA;
  }, [blueprint.archetype, blueprint.metricUnit, calcInputA, calcInputB]);

  const filteredSiblings = useMemo(() => {
    const q = siblingSearch.trim().toLowerCase();
    if (!q) return permittedSiblings;
    return permittedSiblings.filter((s) =>
      `${s.code} ${s.title} ${s.categoryTitle}`.toLowerCase().includes(q)
    );
  }, [permittedSiblings, siblingSearch]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (!q) return true;
      return `${r.subject} ${r.detail} ${r.status} ${r.sector || ''}`.toLowerCase().includes(q);
    });
  }, [rows, search, statusFilter]);

  const addRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditContent || !subject.trim()) return;
    if (editingId) {
      setRows(
        rows.map((r) =>
          r.id === editingId
            ? {
                ...r,
                subject: subject.trim(),
                detail: detail.trim() || r.detail,
                value: Number.isFinite(metricVal) ? metricVal : r.value,
                status: statusVal,
                sector: selectedSector,
                completedSteps: checkedSteps,
              }
            : r
        )
      );
      setEditingId(null);
    } else {
      const row: FunctionExecutionRow = {
        id: `fnrow_${Date.now()}`,
        subject: subject.trim(),
        detail: detail.trim() || `${fn.title} · ${effectiveRole}`,
        value: Number.isFinite(metricVal) ? metricVal : blueprint.defaultMetric,
        status: statusVal,
        sector: selectedSector,
        completedSteps: checkedSteps,
        roleAuthor: effectiveRole,
        createdAt: new Date().toLocaleDateString('es-AR'),
      };
      setRows([row, ...rows]);
    }
    setSubject('');
    setDetail('');
    setCheckedSteps([]);
  };

  const startEdit = (row: FunctionExecutionRow) => {
    if (!canEditContent) return;
    setEditingId(row.id);
    setSubject(row.subject);
    setDetail(row.detail);
    setMetricVal(row.value);
    setStatusVal(row.status);
    setSelectedSector(row.sector || blueprint.matrixSectors[0]);
    setCheckedSteps(row.completedSteps || []);
    setComposerOpen(true);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setSubject('');
    setDetail('');
    setMetricVal(blueprint.defaultMetric);
    setStatusVal(blueprint.statuses[0]);
    setCheckedSteps([]);
  };

  const quickSave = (subj: string, det: string, val: number, st: string) => {
    if (!canEditContent) return;
    const row: FunctionExecutionRow = {
      id: `fnrow_${Date.now()}`,
      subject: subj,
      detail: det,
      value: val,
      status: st,
      sector: selectedSector,
      completedSteps: blueprint.steps.slice(0, 2),
      roleAuthor: effectiveRole,
      createdAt: new Date().toLocaleDateString('es-AR'),
    };
    setRows([row, ...rows]);
  };

  const cycleRowStatus = (id: string) => {
    if (!canEditContent) return;
    setRows(
      rows.map((r) => {
        if (r.id !== id) return r;
        const idx = blueprint.statuses.indexOf(r.status);
        const next = blueprint.statuses[(idx + 1) % blueprint.statuses.length];
        return { ...r, status: next };
      })
    );
  };

  const moveRowStatus = (id: string, nextStatus: string) => {
    if (!canEditContent) return;
    setRows(rows.map((r) => (r.id === id ? { ...r, status: nextStatus } : r)));
  };

  const toggleRowStep = (step: string) => {
    setCheckedSteps((prev) =>
      prev.includes(step) ? prev.filter((s) => s !== step) : [...prev, step]
    );
  };

  const removeRow = (id: string) => {
    if (!canEditContent) return;
    setRows(rows.filter((r) => r.id !== id));
    setSelectedIds((prev) => prev.filter((x) => x !== id));
    if (editingId === id) cancelEdit();
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const allVisibleSelected =
    filteredRows.length > 0 && filteredRows.every((r) => selectedIds.includes(r.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredRows.map((r) => r.id));
    }
  };

  const deleteSelected = () => {
    if (!canEditContent || selectedIds.length === 0) return;
    const toRemove = new Set(selectedIds);
    setRows(rows.filter((r) => !toRemove.has(r.id)));
    if (editingId && toRemove.has(editingId)) cancelEdit();
    setSelectedIds([]);
  };

  const deleteAll = () => {
    if (!canEditContent) return;
    setRows([]);
    setSelectedIds([]);
    cancelEdit();
  };

  const formatMetric = (v: number) =>
    blueprint.metricUnit === 'ARS' ? formatARS(v) : `${v} ${blueprint.metricUnit}`;

  const totalValue = rows.reduce((acc, r) => acc + (Number(r.value) || 0), 0);
  const doneCount = rows.filter((r) => r.status === blueprint.statuses[0]).length;
  const completionPct =
    rows.length > 0
      ? Math.round((doneCount / rows.length) * 100)
      : Math.round((checkedSteps.length / Math.max(1, blueprint.steps.length)) * 100);

  const hasSafeguards =
    fn.requiresClinicalRestriction || fn.requiresMinorConsent || fn.requiresLeadershipApproval;

  return (
    <div className="space-y-5">
      {/* Unified Editorial Header with Hairline KPI Band */}
      <ModernWorkspaceHeader
        topLeftAction={
          <button
            type="button"
            onClick={clearModuleHandoff}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--sp-border-strong)] bg-[var(--sp-surface-3)] hover:bg-[var(--sp-surface-2)] text-xs font-semibold text-[var(--sp-text)] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[var(--sp-accent)]" />
            <span>Volver a {mod?.shortTitle ?? 'Módulo'}</span>
          </button>
        }
        metaSegments={[
          area?.name ?? 'Área Operativa',
          blueprint.archetypeLabel,
          fn.categoryTitle,
        ]}
        title={fn.title}
        subtitle={fn.description}
        helpId={`fn:${fn.id}`}
        notice={
          hasSafeguards || !canEditContent ? (
            <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
              {hasSafeguards && (
                <>
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    Resguardo activo
                  </span>
                  {fn.requiresClinicalRestriction && (
                    <span className="inline-flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Privacidad clínica estricta
                    </span>
                  )}
                  {fn.requiresMinorConsent && <span>· Consentimiento parental requerido</span>}
                  {fn.requiresLeadershipApproval && <span>· Visto bueno de Dirección</span>}
                </>
              )}
              {!canEditContent && (
                <span>· Modo solo lectura: puedes consultar y exportar sin editar registros</span>
              )}
            </div>
          ) : undefined
        }
        actions={
          <>
            {canEditContent && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (editingId) cancelEdit();
                    setComposerOpen((v) => !v);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${accent.btn}`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{composerOpen ? 'Ocultar Carga' : 'Nuevo registro'}</span>
                </button>
                <HelpInfoButton helpId={`fn:${fn.id}:btn_nuevo`} size="xs" />
              </div>
            )}
            <div className="inline-flex items-center gap-1">
              <UniversalExportButton
                label="Exportar / Imprimir"
                buildDocument={() => ({
                  fileBaseName: `${fn.hostModuleId}_${fn.code || fn.id}`,
                  title: fn.title,
                  subtitle: `${fn.code} · ${mod?.title ?? fn.hostModuleId}${area ? ` · ${area.name}` : ''}`,
                  metadata: [
                    { label: 'Área', value: area?.name ?? 'General' },
                    { label: 'Módulo', value: mod?.title ?? fn.hostModuleId },
                    { label: 'Tipo', value: blueprint.archetypeLabel },
                    { label: 'Rol', value: effectiveRole },
                    { label: 'Fecha de emisión', value: new Date().toISOString().slice(0, 10) },
                  ],
                  kpis: [
                    { label: 'Registros activos', value: String(rows.length) },
                    { label: blueprint.statuses[0], value: `${doneCount} (${completionPct}%)` },
                    {
                      label: `Acumulado (${blueprint.metricUnit})`,
                      value: formatMetric(totalValue),
                    },
                  ],
                  columns: [
                    { key: 'subject', label: blueprint.primaryFieldLabel || 'Elemento', width: 28 },
                    { key: 'detail', label: blueprint.secondaryFieldLabel || 'Detalle', width: 34 },
                    { key: 'value', label: blueprint.metricFieldLabel || 'Valor', width: 16 },
                    { key: 'sector', label: 'Sector', width: 18 },
                    { key: 'status', label: 'Estado', width: 16 },
                    { key: 'roleAuthor', label: 'Responsable', width: 18 },
                    { key: 'createdAt', label: 'Fecha', width: 14 },
                  ],
                  rows: filteredRows.map((r) => ({
                    subject: r.subject,
                    detail: r.detail,
                    value: r.value,
                    sector: r.sector || '-',
                    status: r.status,
                    roleAuthor: r.roleAuthor,
                    createdAt: r.createdAt,
                  })),
                  checklist: blueprint.steps,
                  notes: fn.description,
                  blankRowCount: 16,
                  signatureLabels: ['Responsable / Firma', 'Coordinación / V°B°', 'Fecha y Sello'],
                })}
              />
              <HelpInfoButton helpId={`fn:${fn.id}:btn_csv`} size="xs" />
            </div>
          </>
        }
        kpis={[
          {
            label: 'Registros activos',
            value: rows.length,
            hint: `${filteredRows.length} visibles con filtro actual`,
          },
          {
            label: blueprint.statuses[0],
            value: doneCount,
            accent: 'emerald',
            hint: `${completionPct}% del total`,
          },
          {
            label: `Acumulado (${blueprint.metricUnit})`,
            value: formatMetric(totalValue),
            accent: blueprint.accent === 'rose' ? 'rose' : 'sky',
            hint: blueprint.metricFieldLabel,
          },
          {
            label: 'Sede Activa',
            value: activeInstitution.name,
            hint: `Rol: ${effectiveRole}`,
          },
        ]}
      />

      {/* Split Workspace: Sibling Function Navigator + Main Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {permittedSiblings.length > 1 && (
          <aside className="lg:col-span-3 sp-modern-shell overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--sp-border)] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold text-[var(--sp-text)]">
                  <Layers className="w-3.5 h-3.5 text-[var(--sp-accent)]" />
                  <span>{mod?.shortTitle ?? 'Módulo'}</span>
                  <HelpInfoButton helpId={`dock:${fn.hostModuleId}`} size="xs" />
                </span>
                <span className="font-mono text-[11px] text-[var(--sp-text-soft)] tabular-nums">
                  {permittedSiblings.length}
                </span>
              </div>
              {permittedSiblings.length > 5 && (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[var(--sp-text-soft)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={siblingSearch}
                    onChange={(e) => setSiblingSearch(e.target.value)}
                    placeholder="Buscar función..."
                    className="sp-input w-full pl-8 pr-2.5 py-1.5 text-xs"
                  />
                </div>
              )}
            </div>

            <div className="max-h-72 lg:max-h-[540px] overflow-y-auto divide-y divide-[var(--sp-border)] sp-scroll-contain">
              {filteredSiblings.map((sib) => {
                const active = sib.code === fn.code;
                return (
                  <button
                    key={sib.id}
                    type="button"
                    onClick={() =>
                      navigateWithContext({
                        targetModuleId: fn.hostModuleId,
                        subareaId: sib.code,
                      })
                    }
                    className={`w-full text-left px-3.5 py-2.5 transition-colors cursor-pointer flex items-center gap-2.5 ${
                      active
                        ? 'bg-[var(--sp-accent-soft)] text-[var(--sp-text)]'
                        : 'hover:bg-[var(--sp-surface-3)]/70 text-[var(--sp-text-muted)]'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                        active ? accent.bar : 'bg-[var(--sp-border-strong)]'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs leading-snug line-clamp-2 ${
                          active ? 'font-bold text-[var(--sp-text)]' : 'font-medium'
                        }`}
                      >
                        {sib.title}
                      </p>
                    </div>
                    <HelpInfoButton helpId={`fn:${sib.id}`} size="xs" className="shrink-0" />
                  </button>
                );
              })}
            </div>
          </aside>
        )}

        <div
          className={
            permittedSiblings.length > 1 ? 'lg:col-span-9 space-y-5 min-w-0' : 'lg:col-span-12 space-y-5 min-w-0'
          }
        >
          {/* Specialized Interactive Console per Archetype */}
          {(blueprint.archetype === 'calculator_studio' ||
            blueprint.archetype === 'ledger_ars') && (
            <section className="sp-modern-shell p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--sp-border)]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`h-8 w-8 rounded-lg border border-[var(--sp-border)] flex items-center justify-center shrink-0 ${accent.softBg} ${accent.text}`}
                  >
                    <Calculator className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-xs sm:text-sm font-bold text-[var(--sp-text)] truncate inline-flex items-center gap-1.5">
                      <span>{blueprint.calcFormulaLabel}</span>
                      <HelpInfoButton helpId={`fn:${fn.id}:calculo`} size="xs" />
                    </h3>
                    <p className="text-[11px] text-[var(--sp-text-muted)]">
                      Resultado calculado en tiempo real:{' '}
                      <span className={`font-mono font-bold tabular-nums ${accent.text}`}>
                        {formatMetric(computedCalcValue)}
                      </span>
                    </p>
                  </div>
                </div>
                {canEditContent && (
                  <div className="inline-flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        quickSave(
                          `${fn.title} (${formatMetric(computedCalcValue)})`,
                          `Base ${calcInputA} ${blueprint.calcA?.unit ?? ''} · Factor ${calcInputB} ${blueprint.calcB?.unit ?? ''}`,
                          computedCalcValue,
                          blueprint.statuses[0]
                        )
                      }
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${accent.btn}`}
                    >
                      Guardar Resultado
                    </button>
                    <HelpInfoButton helpId={`fn:${fn.id}:guardar_calculo`} size="xs" />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-medium text-[var(--sp-text-muted)]">
                      {blueprint.calcA?.label ?? 'Base A'}
                    </label>
                    <span className="font-mono text-xs font-bold tabular-nums text-[var(--sp-text)]">
                      {calcInputA} {blueprint.calcA?.unit ?? ''}
                    </span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    value={calcInputA}
                    onChange={(e) => setCalcInputA(Math.max(0, Number(e.target.value)))}
                    className="sp-input w-full px-3 py-2 font-mono tabular-nums text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-medium text-[var(--sp-text-muted)]">
                      {blueprint.calcB?.label ?? 'Factor B'}
                    </label>
                    <span className="font-mono text-xs font-bold tabular-nums text-[var(--sp-text)]">
                      {calcInputB} {blueprint.calcB?.unit ?? ''}
                    </span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    value={calcInputB}
                    onChange={(e) => setCalcInputB(Math.max(0, Number(e.target.value)))}
                    className="sp-input w-full px-3 py-2 font-mono tabular-nums text-xs"
                  />
                </div>
              </div>

              {blueprint.archetype === 'calculator_studio' ? (
                <div className="grid grid-cols-5 gap-2 pt-1">
                  {[65, 75, 85, 95, 100].map((pct) => (
                    <div
                      key={pct}
                      className="rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-3)]/60 px-2.5 py-2 text-center"
                    >
                      <div className="font-mono text-[10px] text-[var(--sp-text-soft)]">
                        {pct}%
                      </div>
                      <div className="font-mono text-xs font-bold tabular-nums text-[var(--sp-text)] mt-0.5">
                        {formatMetric(Math.round((computedCalcValue * pct) / 100))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-[11px] text-[var(--sp-text-muted)]">
                    <span>Neto aplicable después de bonificación ({Math.min(100, calcInputB)}%)</span>
                    <span className="font-mono font-bold tabular-nums text-[var(--sp-text)]">
                      {formatARS(computedCalcValue)} / {formatARS(calcInputA)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--sp-surface-3)] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-150 ${accent.bar}`}
                      style={{
                        width: `${calcInputA > 0 ? Math.min(100, Math.round((computedCalcValue / calcInputA) * 100)) : 0}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </section>
          )}

          {blueprint.archetype === 'clinical_wellness_log' && (
            <section className="sp-modern-shell p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 text-xs min-w-0 flex-1">
                <p className="font-display font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>Modo Orientativo & Resguardo de Salud</span>
                  <HelpInfoButton helpId={`fn:${fn.id}:resguardo_salud`} size="xs" isMandatoryWarning />
                </p>
                <p className="text-[var(--sp-text-muted)] leading-relaxed">
                  Las anotaciones de bienestar y seguimiento operativo no reemplazan diagnóstico ni indicación médica profesional.
                </p>
              </div>
              {canEditContent && (
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {[3, 5, 7, 9].map((score) => (
                    <button
                      key={score}
                      type="button"
                      onClick={() =>
                        quickSave(
                          `Chequeo ${extractCorePhrase(fn.title)} · Índice ${score}/10`,
                          score >= 7
                            ? 'Sin alertas · Apto para actividad'
                            : 'Bajar intensidad o consultar staff',
                          score,
                          score >= 7 ? blueprint.statuses[0] : blueprint.statuses[1]
                        )
                      }
                      className="px-3 py-1.5 rounded-lg border border-[var(--sp-border-strong)] bg-[var(--sp-surface-3)]/70 hover:border-rose-500/50 text-xs font-mono font-semibold text-[var(--sp-text)] cursor-pointer transition-colors whitespace-nowrap"
                    >
                      + {score}/10
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {blueprint.archetype === 'matrix_evaluator' && (
            <section className="sp-modern-shell p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-display font-bold text-[var(--sp-text)] inline-flex items-center gap-1.5">
                  <span>Mapa de Sectores & Rúbrica Activa</span>
                  <HelpInfoButton helpId={`fn:${fn.id}:matriz_sectores`} size="xs" />
                </span>
                <span className="font-mono text-[11px] text-[var(--sp-text-muted)]">
                  Activo: {selectedSector}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                {blueprint.matrixSectors.map((sector) => {
                  const active = selectedSector === sector;
                  const sectorCount = rows.filter((r) => r.sector === sector).length;
                  return (
                    <button
                      key={sector}
                      type="button"
                      onClick={() => setSelectedSector(sector)}
                      className={`rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer ${
                        active
                          ? `${accent.btn} border-transparent`
                          : 'border-[var(--sp-border)] bg-[var(--sp-surface-3)]/60 hover:border-[var(--sp-border-strong)] text-[var(--sp-text)]'
                      }`}
                    >
                      <div className="text-xs font-bold truncate">{sector}</div>
                      <div
                        className={`font-mono text-[10px] tabular-nums mt-0.5 ${
                          active ? 'text-white/85' : 'text-[var(--sp-text-soft)]'
                        }`}
                      >
                        {sectorCount} reg.
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Collapsible Clean Composer */}
          {canEditContent && composerOpen && (
            <form onSubmit={addRecord} className="sp-modern-shell p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--sp-border)]">
                <span className="font-display text-xs font-bold text-[var(--sp-text)] inline-flex items-center gap-1.5">
                  <span>{editingId ? 'Editar registro' : 'Crear nuevo registro'}</span>
                  <HelpInfoButton helpId={`fn:${fn.id}:formulario`} size="xs" />
                </span>
                <div className="flex items-center gap-3">
                  {editingId && (
                    <button
                      type="button"
                      onClick={cancelEdit}
                      className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                    >
                      Cancelar edición
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setComposerOpen(false)}
                    className="text-[11px] font-medium text-[var(--sp-text-soft)] hover:text-[var(--sp-text)] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Minimizar</span>
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {blueprint.archetype === 'verification_checklist' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                  {blueprint.matrixSectors.map((sector) => {
                    const active = selectedSector === sector;
                    return (
                      <button
                        key={sector}
                        type="button"
                        onClick={() => setSelectedSector(sector)}
                        className={`px-2.5 py-2 rounded-lg border text-xs font-semibold text-left cursor-pointer transition ${
                          active
                            ? `${accent.btn} border-transparent`
                            : 'border-[var(--sp-border)] bg-[var(--sp-surface-3)]/60 text-[var(--sp-text)] hover:border-[var(--sp-border-strong)]'
                        }`}
                      >
                        {sector}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <div className="md:col-span-5">
                  <label className="text-[11px] font-medium text-[var(--sp-text-muted)] block mb-1">
                    {blueprint.primaryFieldLabel}
                  </label>
                  <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder={`Ej: ${blueprint.presets[0]}`}
                    className="sp-input w-full px-3 py-2 text-xs"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="text-[11px] font-medium text-[var(--sp-text-muted)] block mb-1">
                    {blueprint.secondaryFieldLabel}
                  </label>
                  <input
                    value={detail}
                    onChange={(e) => setDetail(e.target.value)}
                    placeholder={`${selectedSector} · detalle...`}
                    className="sp-input w-full px-3 py-2 text-xs"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-[11px] font-medium text-[var(--sp-text-muted)] block mb-1">
                    {blueprint.metricFieldLabel}
                  </label>
                  <input
                    type="number"
                    value={metricVal}
                    onChange={(e) => setMetricVal(Number(e.target.value))}
                    className="sp-input w-full px-3 py-2 text-xs font-mono tabular-nums"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-[11px] font-medium text-[var(--sp-text-muted)] block mb-1">
                    Estado
                  </label>
                  <select
                    value={statusVal}
                    onChange={(e) => setStatusVal(e.target.value)}
                    className="sp-input w-full px-3 py-2 text-xs"
                  >
                    {blueprint.statuses.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  {blueprint.steps.map((step) => {
                    const checked = checkedSteps.includes(step);
                    return (
                      <label
                        key={step}
                        className="inline-flex items-center gap-1.5 text-xs cursor-pointer select-none"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRowStep(step)}
                          className="accent-rose-600 rounded"
                        />
                        <span
                          className={
                            checked
                              ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                              : 'text-[var(--sp-text-muted)]'
                          }
                        >
                          {step}
                        </span>
                      </label>
                    );
                  })}
                </div>
                <div className="inline-flex items-center gap-1">
                  <button
                    type="submit"
                    className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${accent.btn}`}
                  >
                    {editingId ? <Pencil className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    <span>{editingId ? 'Guardar cambios' : 'Guardar registro'}</span>
                  </button>
                  <HelpInfoButton helpId={`fn:${fn.id}:btn_guardar`} size="xs" />
                </div>
              </div>
            </form>
          )}

          {/* Records / Archetype Surface */}
          <section className="sp-modern-shell p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-3.5 h-3.5 text-[var(--sp-text-soft)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar en registros..."
                  className="sp-input w-full pl-8 pr-3 py-1.5 text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <ModernSegmentedTabs
                  value={statusFilter}
                  onChange={setStatusFilter}
                  items={[
                    { id: 'ALL', label: 'Todos', count: rows.length },
                    ...blueprint.statuses.map((st) => ({
                      id: st,
                      label: st,
                      count: rows.filter((r) => r.status === st).length,
                    })),
                  ]}
                />
                <HelpInfoButton helpId={`fn:${fn.id}:filtros`} size="xs" />
                {canEditContent && !composerOpen && (
                  <button
                    type="button"
                    onClick={() => setComposerOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--sp-border-strong)] text-xs font-semibold text-[var(--sp-text)] hover:bg-[var(--sp-surface-3)] cursor-pointer"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                    <span>Carga</span>
                  </button>
                )}
              </div>
            </div>

            {canEditContent && rows.length > 0 && (
              <CrudBulkActionsBar
                totalCount={rows.length}
                selectedCount={selectedIds.length}
                allSelected={allVisibleSelected}
                onToggleSelectAll={toggleSelectAll}
                onClearSelection={() => setSelectedIds([])}
                onEditSelected={
                  selectedIds.length === 1
                    ? () => {
                        const target = rows.find((x) => x.id === selectedIds[0]);
                        if (target) startEdit(target);
                      }
                    : undefined
                }
                onDeleteSelected={deleteSelected}
                onDeleteAll={deleteAll}
                helpIdPrefix={`fn:${fn.id}:crud`}
                itemLabelPlural="registros"
              />
            )}

            {filteredRows.length === 0 ? (
              <ModernEmptyState
                icon={<ClipboardCheck className="w-5 h-5" />}
                title="Sin registros todavía"
                description={
                  canEditContent
                    ? `Espacio dedicado para ${fn.title}. Completa el formulario superior o aplica una plantilla rápida para generar tu primer registro.`
                    : `No hay registros visibles para tu perfil de solo lectura en ${fn.title}.`
                }
                actionLabel={canEditContent ? `Crear registro rápido (${blueprint.presets[0]})` : undefined}
                onAction={
                  canEditContent
                    ? () =>
                        quickSave(
                          blueprint.presets[0],
                          `${fn.categoryTitle} · ${effectiveRole}`,
                          blueprint.defaultMetric,
                          blueprint.statuses[0]
                        )
                    : undefined
                }
              />
            ) : blueprint.archetype === 'workflow_kanban' ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {blueprint.statuses.map((colStatus) => {
                  const colRows = filteredRows.filter((r) => r.status === colStatus);
                  return (
                    <div
                      key={colStatus}
                      className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)]/55 p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-[var(--sp-border)]">
                        <span className="font-display text-xs font-bold text-[var(--sp-text)]">
                          {colStatus}
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums text-[var(--sp-text-muted)]">
                          {colRows.length}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {colRows.map((row) => (
                          <div
                            key={row.id}
                            className={`rounded-lg border p-3 space-y-2 ${
                              selectedIds.includes(row.id)
                                ? 'border-rose-500/50 bg-rose-500/[0.04]'
                                : 'border-[var(--sp-border)] bg-[var(--sp-surface-2)]'
                            }`}
                          >
                            <div className="flex items-start gap-2">
                              {canEditContent && (
                                <input
                                  type="checkbox"
                                  checked={selectedIds.includes(row.id)}
                                  onChange={() => toggleSelect(row.id)}
                                  aria-label={`Seleccionar ${row.subject}`}
                                  className="mt-0.5 rounded accent-rose-600 cursor-pointer shrink-0"
                                />
                              )}
                              <p className="text-xs font-bold text-[var(--sp-text)] leading-snug">
                                {row.subject}
                              </p>
                            </div>
                            <p className="text-[11px] text-[var(--sp-text-muted)] leading-relaxed">
                              {row.detail}
                            </p>
                            <div className="flex items-center justify-between pt-1.5 border-t border-[var(--sp-border)]">
                              <span
                                className={`font-mono text-xs font-bold tabular-nums ${accent.text}`}
                              >
                                {formatMetric(row.value)}
                              </span>
                              {canEditContent && (
                                <div className="flex items-center gap-1">
                                  {blueprint.statuses
                                    .filter((s) => s !== colStatus)
                                    .map((targetSt) => (
                                      <button
                                        key={targetSt}
                                        type="button"
                                        onClick={() => moveRowStatus(row.id, targetSt)}
                                        className="px-1.5 py-0.5 rounded border border-[var(--sp-border-strong)] text-[10px] font-medium text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] cursor-pointer inline-flex items-center gap-0.5"
                                      >
                                        <ArrowRight className="w-2.5 h-2.5" />
                                        <span>{targetSt.split(' ')[0]}</span>
                                      </button>
                                    ))}
                                  <button
                                    type="button"
                                    onClick={() => startEdit(row)}
                                    className="p-1 text-[var(--sp-text-soft)] hover:text-sky-500 cursor-pointer"
                                    title="Editar"
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removeRow(row.id)}
                                    className="p-1 text-[var(--sp-text-soft)] hover:text-rose-500 cursor-pointer"
                                    title="Eliminar"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : blueprint.archetype === 'ledger_ars' ||
              blueprint.archetype === 'audit_register' ? (
              <div className="overflow-x-auto">
                <table className="sp-modern-table w-full text-xs text-left border-collapse">
                  <thead>
                    <tr>
                      {canEditContent && (
                        <th className="py-2.5 pr-2 w-8">
                          <input
                            type="checkbox"
                            checked={allVisibleSelected}
                            onChange={toggleSelectAll}
                            aria-label="Seleccionar todos"
                            className="rounded accent-rose-600 cursor-pointer"
                          />
                        </th>
                      )}
                      <th className="py-2.5 pr-3">{blueprint.primaryFieldLabel}</th>
                      <th className="py-2.5 px-3">{blueprint.secondaryFieldLabel}</th>
                      <th className="py-2.5 px-3 text-right">{blueprint.metricFieldLabel}</th>
                      <th className="py-2.5 px-3">Estado</th>
                      <th className="py-2.5 pl-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRows.map((row) => (
                      <tr key={row.id} className={selectedIds.includes(row.id) ? 'bg-rose-500/[0.04]' : ''}>
                        {canEditContent && (
                          <td className="py-3 pr-2">
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(row.id)}
                              onChange={() => toggleSelect(row.id)}
                              aria-label={`Seleccionar ${row.subject}`}
                              className="rounded accent-rose-600 cursor-pointer"
                            />
                          </td>
                        )}
                        <td className="py-3 pr-3 font-semibold text-[var(--sp-text)]">
                          {row.subject}
                          <span className="block text-[10px] font-mono text-[var(--sp-text-soft)] mt-0.5">
                            {row.createdAt} · {row.roleAuthor}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-[var(--sp-text-muted)]">{row.detail}</td>
                        <td className="py-3 px-3 text-right font-mono font-bold tabular-nums text-[var(--sp-text)]">
                          {formatMetric(row.value)}
                        </td>
                        <td className="py-3 px-3">
                          {canEditContent ? (
                            <button
                              type="button"
                              onClick={() => cycleRowStatus(row.id)}
                              className={`text-[11px] font-semibold cursor-pointer hover:underline ${accent.text}`}
                            >
                              {row.status}
                            </button>
                          ) : (
                            <span className={`text-[11px] font-semibold ${accent.text}`}>{row.status}</span>
                          )}
                        </td>
                        <td className="py-3 pl-3 text-right whitespace-nowrap">
                          {canEditContent ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => startEdit(row)}
                                className="p-1 text-[var(--sp-text-soft)] hover:text-sky-500 cursor-pointer"
                                title="Editar"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeRow(row.id)}
                                className="p-1 text-[var(--sp-text-soft)] hover:text-rose-500 cursor-pointer"
                                title="Eliminar"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-[var(--sp-text-soft)]">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-[var(--sp-border-strong)] font-bold">
                      <td
                        colSpan={canEditContent ? 3 : 2}
                        className="py-3 text-right text-[11px] text-[var(--sp-text-muted)]"
                      >
                        Total ({filteredRows.length} filas)
                      </td>
                      <td className={`py-3 px-3 text-right font-mono tabular-nums ${accent.text}`}>
                        {formatMetric(filteredRows.reduce((s, r) => s + r.value, 0))}
                      </td>
                      <td colSpan={2} />
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : blueprint.archetype === 'schedule_timeline' ? (
              <div className="relative pl-5 space-y-2.5 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-[var(--sp-border-strong)]">
                {filteredRows.map((row) => (
                  <div
                    key={row.id}
                    className="relative rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)]/45 px-4 py-3"
                  >
                    <span
                      className={`w-2.5 h-2.5 rounded-full absolute -left-[17px] top-4 ring-4 ring-[var(--sp-surface-2)] ${accent.bar}`}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[var(--sp-text)]">
                          {canEditContent && (
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(row.id)}
                              onChange={() => toggleSelect(row.id)}
                              aria-label={`Seleccionar ${row.subject}`}
                              className="rounded accent-rose-600 cursor-pointer shrink-0"
                            />
                          )}
                          <CalendarClock className={`w-3.5 h-3.5 shrink-0 ${accent.text}`} />
                          <span>{row.subject}</span>
                          <span className="font-mono text-[11px] text-[var(--sp-text-soft)] font-normal">
                            · {row.createdAt}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--sp-text-muted)] mt-1">{row.detail}</p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="font-mono text-xs font-bold tabular-nums text-[var(--sp-text)]">
                          {formatMetric(row.value)}
                        </span>
                        {canEditContent ? (
                          <>
                            <button
                              type="button"
                              onClick={() => cycleRowStatus(row.id)}
                              className={`text-[11px] font-semibold cursor-pointer hover:underline ${accent.text}`}
                            >
                              {row.status}
                            </button>
                            <button
                              type="button"
                              onClick={() => startEdit(row)}
                              className="p-1 text-[var(--sp-text-soft)] hover:text-sky-500 cursor-pointer"
                              title="Editar"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeRow(row.id)}
                              className="p-1 text-[var(--sp-text-soft)] hover:text-rose-500 cursor-pointer"
                              title="Eliminar"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <span className={`text-[11px] font-semibold ${accent.text}`}>{row.status}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="divide-y divide-[var(--sp-border)] border border-[var(--sp-border)] rounded-xl overflow-hidden">
                {filteredRows.map((row) => {
                  const barPct = Math.min(
                    100,
                    Math.max(
                      8,
                      Math.round(
                        (row.value / (blueprint.archetype === 'verification_checklist' ? 100 : 10)) *
                          100
                      )
                    )
                  );
                  return (
                    <div
                      key={row.id}
                      className="px-4 py-3.5 bg-[var(--sp-surface-2)] hover:bg-[var(--sp-surface-3)]/40 transition-colors space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            {canEditContent && (
                              <input
                                type="checkbox"
                                checked={selectedIds.includes(row.id)}
                                onChange={() => toggleSelect(row.id)}
                                aria-label={`Seleccionar ${row.subject}`}
                                className="rounded accent-rose-600 cursor-pointer shrink-0"
                              />
                            )}
                            {blueprint.archetype === 'matrix_evaluator' && row.sector && (
                              <span className={`font-mono font-bold ${accent.text}`}>
                                {row.sector} ·
                              </span>
                            )}
                            <span className="font-bold text-[var(--sp-text)]">{row.subject}</span>
                            <span className="font-mono text-[11px] text-[var(--sp-text-soft)]">
                              · {row.createdAt}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--sp-text-muted)] mt-0.5">{row.detail}</p>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className="font-mono text-xs font-bold tabular-nums text-[var(--sp-text)]">
                            {formatMetric(row.value)}
                          </span>
                          {canEditContent ? (
                            <>
                              <button
                                type="button"
                                onClick={() => cycleRowStatus(row.id)}
                                className={`text-[11px] font-semibold cursor-pointer hover:underline ${accent.text}`}
                              >
                                {row.status}
                              </button>
                              <button
                                type="button"
                                onClick={() => startEdit(row)}
                                className="p-1 text-[var(--sp-text-soft)] hover:text-sky-500 cursor-pointer"
                                title="Editar"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeRow(row.id)}
                                className="p-1 text-[var(--sp-text-soft)] hover:text-rose-500 cursor-pointer"
                                title="Eliminar"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <span className={`text-[11px] font-semibold ${accent.text}`}>{row.status}</span>
                          )}
                        </div>
                      </div>
                      {(blueprint.archetype === 'verification_checklist' ||
                        blueprint.archetype === 'matrix_evaluator' ||
                        blueprint.archetype === 'clinical_wellness_log') && (
                        <div className="h-1.5 rounded-full bg-[var(--sp-surface-3)] overflow-hidden">
                          <div className={`h-full ${accent.bar}`} style={{ width: `${barPct}%` }} />
                        </div>
                      )}
                      {row.completedSteps.length > 0 && (
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-emerald-600 dark:text-emerald-400">
                          {row.completedSteps.map((st) => (
                            <span key={st} className="inline-flex items-center gap-1">
                              {blueprint.archetype === 'verification_checklist' ? (
                                <Check className="w-3 h-3" />
                              ) : (
                                <CheckCircle2 className="w-3 h-3" />
                              )}
                              {st}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <footer className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--sp-text-soft)] px-1">
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--sp-accent)]" />
              <span>
                Espacio dedicado · {blueprint.archetypeLabel}
              </span>
            </span>
            <span>Institución: {activeInstitution.name}</span>
          </footer>
        </div>
      </div>
    </div>
  );
};
