import { EmergencyAlert, EmergencyType } from '../types/sportpro';

export interface BrigadeMember {
  id: string;
  name: string;
  role: string;
  specialty: string;
  internalExt: string;
  sector: string;
  onDuty: boolean;
}

export interface SafetyPoint {
  id: string;
  name: string;
  kind: 'Punto de Encuentro' | 'DEA / Desfibrilador' | 'Corte Energía / Gas' | 'Enfermería';
  location: string;
  details: string;
  status: 'Operativo' | 'Revisar';
}

export interface SafetyEquipmentItem {
  id: string;
  assetCode: string;
  name: string;
  location: string;
  expiryDateISO: string;
  lastCheckedISO: string;
  checkedBy: string;
  status: 'Vigente' | 'Reponer / Vence Pronto' | 'Fuera de Servicio';
  notes: string;
}

export interface IncidentLogEntry {
  id: string;
  createdAt: string;
  kind: 'Incidente Médico Menor' | 'Seguridad / Acceso' | 'Riesgo Edilicio' | 'Casi-Accidente' | 'Simulacro';
  severity: 'Baja' | 'Moderada' | 'Alta' | 'Crítica';
  location: string;
  affectedPerson: string;
  summary: string;
  actionTaken: string;
  reportedBy: string;
  status: 'Abierto' | 'En Seguimiento' | 'Cerrado';
  evacuationSeconds?: number;
}

export interface EmergencyPhoneDirectoryItem {
  number: string;
  label: string;
  scope: string;
  priority: 'critical' | 'rescue' | 'support';
}

export interface InstitutionEmergencyContact {
  id: string;
  label: string;
  phone: string;
  notes: string;
}

export const OFFICIAL_EMERGENCY_NUMBERS: EmergencyPhoneDirectoryItem[] = [
  { number: '911', label: 'Policía / Emergencias Unificadas', scope: 'Seguridad, intrusión y urgencia general', priority: 'critical' },
  { number: '107', label: 'SAME / Ambulancia Médica', scope: 'Paro cardíaco, trauma grave y traslado', priority: 'critical' },
  { number: '100', label: 'Bomberos / Rescate', scope: 'Incendio, humo, fuga de gas y atrapamientos', priority: 'rescue' },
  { number: '112', label: 'Emergencias Internacional (Móvil)', scope: 'Red celular incluso sin señal de operador', priority: 'critical' },
  { number: '103', label: 'Defensa Civil', scope: 'Tormenta eléctrica, derrumbes y riesgo estructural', priority: 'rescue' },
  { number: '106', label: 'Prefectura Naval', scope: 'Emergencias náuticas, remo y espejos de agua', priority: 'rescue' },
  { number: '0800-222-9911', label: 'Toxicología (Centro Nacional)', scope: 'Intoxicaciones, químicos y cloro de piscina', priority: 'support' },
  { number: '102', label: 'Protección Niñez y Adolescencia', scope: 'Asistencia urgente a menores en predios', priority: 'support' },
  { number: '135', label: 'Asistencia Crisis / Salud Mental', scope: 'Contención psicológica inmediata 24 hs', priority: 'support' },
  { number: '144', label: 'Atención Violencia de Género', scope: 'Contención, asesoramiento y derivación 24 hs', priority: 'support' },
];

export type PatientConditionState =
  | 'Consciente y respira normal'
  | 'Consciente con dolor / traumatismo'
  | 'Inconsciente — respira'
  | 'Inconsciente — NO respira (RCP urgente)';

export const PATIENT_CONDITION_OPTIONS: PatientConditionState[] = [
  'Consciente y respira normal',
  'Consciente con dolor / traumatismo',
  'Inconsciente — respira',
  'Inconsciente — NO respira (RCP urgente)',
];

export function getDefaultConditionForEmergencyType(type: EmergencyType): PatientConditionState {
  switch (type) {
    case 'Paro cardíaco / RCP':
      return 'Inconsciente — NO respira (RCP urgente)';
    case 'Traumatismo / Hemorragia':
    case 'Golpe de calor':
      return 'Consciente con dolor / traumatismo';
    case 'Ahogamiento / Piscina':
      return 'Inconsciente — respira';
    default:
      return 'Consciente y respira normal';
  }
}

export function getEmergencyImmediateAction(
  type: EmergencyType,
  condition?: PatientConditionState
): string {
  let primaryAction: string;

  switch (type) {
    case 'Paro cardíaco / RCP':
      primaryAction =
        'ACCIÓN INMEDIATA: Apoyá al paciente boca arriba en superficie firme, iniciá compresiones torácicas a 110 LPM (5-6 cm) y pedí el DEA + SAME (107) sin demora.';
      break;
    case 'Traumatismo / Hemorragia':
      primaryAction =
        'ACCIÓN INMEDIATA: Inmovilizá cuello y extremidad afectada sin desplazar al paciente; aplicá presión directa firme con gasa estéril sobre el sangrado y llamá al 107.';
      break;
    case 'Incendio / Humo':
      primaryAction =
        'ACCIÓN INMEDIATA: Activá el pulsador de incendio, cortá energía eléctrica/gas del sector y evacuá hacia el Punto de Encuentro sin usar ascensores. Llamá a Bomberos (100).';
      break;
    case 'Tormenta eléctrica':
      primaryAction =
        'ACCIÓN INMEDIATA: Suspendé de inmediato toda actividad al aire libre y piletas; resguardá a deportistas y público bajo techo lejos de aberturas y estructuras metálicas.';
      break;
    case 'Fuga de gas / Químicos':
      primaryAction =
        'ACCIÓN INMEDIATA: NO acciones interruptores ni generes chispas; cerrá la válvula maestra si es seguro, ventilá el área, evacuá a 50 m y llamá al 100 / Toxicología.';
      break;
    case 'Ahogamiento / Piscina':
      primaryAction =
        'ACCIÓN INMEDIATA: Ejecutá rescate acuático seguro, despejá vía aérea y administrá 5 ventilaciones de rescate si no respira; secá el tórax antes de colocar el DEA.';
      break;
    case 'Golpe de calor':
      primaryAction =
        'ACCIÓN INMEDIATA: Retirá al atleta a sombra o ambiente climatizado, aflojá indumentaria, aplicá frío en cuello/axilas/ingles e hidratá solo si está lúcido.';
      break;
    case 'Seguridad / Intrusión':
      primaryAction =
        'ACCIÓN INMEDIATA: Asegurá accesos, molinetes y vestuarios sin confrontar; resguardá a menores y socios en zona interna segura y llamá de inmediato al 911.';
      break;
    case 'Emergencia general (PAS)':
    default:
      primaryAction =
        'ACCIÓN INMEDIATA: Aplicá regla PAS — PROTEGER el perímetro y cortar riesgos, AVISAR al 911/107 indicando portón de ingreso, y SOCORRER sin movilizar innecesariamente.';
      break;
  }

  if (
    condition === 'Inconsciente — NO respira (RCP urgente)' &&
    type !== 'Paro cardíaco / RCP'
  ) {
    return `${primaryAction} PRIORIDAD VITAL: Si el afectado no respira, iniciá compresiones RCP a 110 LPM y pedí el DEA.`;
  }

  if (
    condition === 'Inconsciente — respira' &&
    type !== 'Paro cardíaco / RCP' &&
    type !== 'Ahogamiento / Piscina'
  ) {
    return `${primaryAction} PACIENTE INCONSCIENTE: Colocalo en posición lateral de seguridad y controlá respiración cada 30s.`;
  }

  return primaryAction;
}

export function getPatientConditionGuidance(condition: PatientConditionState): string {
  switch (condition) {
    case 'Inconsciente — NO respira (RCP urgente)':
      return 'ESTADO DEL PACIENTE: Apoyá al paciente boca arriba en superficie firme, iniciá compresiones torácicas a 110 LPM (5-6 cm) y pedí el DEA sin demora.';
    case 'Inconsciente — respira':
      return 'POSICIÓN LATERAL DE SEGURIDAD: No des líquidos ni alimentos, mantené la vía aérea despejada y controlá respiración cada 30 segundos.';
    case 'Consciente con dolor / traumatismo':
      return 'INMOVILIZACIÓN: No muevas cuello ni extremidad afectada, aplicá compresión directa si hay sangrado y mantené calma térmica.';
    default:
      return 'ACOMPAÑAMIENTO: Mantené al paciente sentado o recostado en lugar seguro y vigilá signos de mareo, palidez o falta de aire.';
  }
}

export interface EmergencyStoreState {
  brigade: BrigadeMember[];
  safetyPoints: SafetyPoint[];
  equipment: SafetyEquipmentItem[];
  incidents: IncidentLogEntry[];
  customContacts: InstitutionEmergencyContact[];
}

export function buildSeedEmergencyState(_institutionId: string, _defaultUser: string): EmergencyStoreState {
  return {
    customContacts: [],
    brigade: [],
    safetyPoints: [],
    equipment: [],
    incidents: [],
  };
}

export function exportEmergencyPIRCSV(
  emergencyHistory: EmergencyAlert[],
  incidents: IncidentLogEntry[],
  institutionName: string
): void {
  const esc = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows: string[] = [
    ['Institución', institutionName].map(esc).join(','),
    '',
    ['Origen', 'Fecha/Hora', 'Tipo', 'Severidad / Estado', 'Ubicación', 'Detalle / Acción']
      .map(esc)
      .join(','),
  ];

  emergencyHistory.forEach((ev) => {
    rows.push(
      [
        'Alerta Global SOS',
        ev.createdAt || '',
        ev.type,
        ev.status,
        ev.location,
        `${ev.title} (Emitido por ${ev.emitterName})`,
      ]
        .map(esc)
        .join(',')
    );
  });

  incidents.forEach((inc) => {
    rows.push(
      [
        inc.kind,
        inc.createdAt,
        inc.affectedPerson,
        `${inc.severity} / ${inc.status}`,
        inc.location,
        `${inc.summary} — Acción: ${inc.actionTaken}`,
      ]
        .map(esc)
        .join(',')
    );
  });

  const blob = new Blob([`\ufeff${rows.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SportPro_Seguridad_PIR_${institutionName.replace(/\s+/g, '_')}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatDrillDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const EMERGENCY_QUICK_LOCATIONS = [
  'Cancha Principal — Sector Norte',
  'Estadio Central — Tribuna / Vestuarios',
  'Sala Smart Gym — Zona Peso Libre',
  'Box Funcional / Piscina Climatizada',
  'Consultorio Médico / Enfermería',
  'Estacionamiento & Portería',
];

export type { EmergencyType };
