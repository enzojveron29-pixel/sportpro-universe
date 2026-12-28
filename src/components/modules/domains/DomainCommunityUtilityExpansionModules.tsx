import React, { useState } from 'react';
import { Car, Dumbbell, Gauge, Vote } from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import {
  DomainTemplateShell,
  UnifiedDomainRecord,
  UnifiedModuleSpec,
} from '../shared/DomainTemplateViews';
import { formatARS, useScopedState } from './domainUtils';

export const COMMUNITY_UTILITY_EXPANSION_SPECS: Record<string, UnifiedModuleSpec> = {
  // === Área 115: Estacionamiento, Accesos Vehiculares y Movilidad ===
  est_cocheras_abonos: {
    layout: 'interactive_calculator',
    accent: 'cyan',
    areaLabel: 'Área 115 · Estacionamiento & Movilidad',
    title: 'Cocheras, Abonos & Estacionamiento Matchday',
    subtitle:
      'Asignación de plazas cubiertas/descubiertas, abonos mensuales ARS$, sectores VIP matchday y bicicleteros',
    primaryLabel: 'Sector / Plaza / Abonado',
    primaryPlaceholder: 'Ej: Plaza C-14 · Cubierta · Familia Gómez',
    secondaryLabel: 'Patente / Tipo de Vehículo / Vigencia',
    secondaryPlaceholder: 'Ej: AB 123 CD · Auto · Abono mensual vigente',
    metricLabel: 'Tarifa Mensual (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['Abono Activo', 'Matchday', 'Disponible'],
    presets: ['Plaza Cubierta', 'Estac. Descubierto', 'Cochera VIP Matchday', 'Bicicletero QR'],
    checklist: [
      'Patente y titular verificados en padrón',
      'Comprobante de abono mensual registrado',
      'QR / oblea de acceso vehicular asignada',
    ],
    ctaLabel: 'Registrar Plaza',
  },
  est_accesos_patentes_flujo: {
    layout: 'timeline_schedule',
    accent: 'sky',
    areaLabel: 'Área 115 · Estacionamiento & Movilidad',
    title: 'Control de Patentes, Proveedores & Cargas',
    subtitle:
      'Registro horario de ingresos/egresos vehiculares, proveedores de buffet/obra, ambulancias y turnos de descarga',
    primaryLabel: 'Patente / Proveedor / Móvil',
    primaryPlaceholder: 'Ej: AE 456 FG · Distribuidora Bebidas Buffet',
    secondaryLabel: 'Motivo / Chofer / Dársena',
    secondaryPlaceholder: 'Ej: Descarga en portón lateral · Autorizó Administración',
    metricLabel: 'Minutos de Estadía',
    metricUnit: 'min',
    defaultMetric: 30,
    statuses: ['En Predio', 'Programado', 'Egresado'],
    presets: ['Proveedor Buffet', 'Móvil Obra / Mant.', 'Ambulancia / Emerg.', 'Visita Oficial'],
    checklist: [
      'Documento del conductor verificado en portón',
      'Dársena despejada para maniobra segura',
      'Hora real de egreso confirmada',
    ],
    ctaLabel: 'Registrar Movimiento',
  },

  // === Área 116: Calistenia, Parkour y Carreras de Obstáculos (OCR) ===
  cal_barras_progresiones: {
    layout: 'interactive_calculator',
    accent: 'amber',
    areaLabel: 'Área 116 · Calistenia, Parkour & OCR',
    title: 'Parque de Calistenia, Skills & Progresiones',
    subtitle:
      'Control de niveles técnicos (muscle-up, front lever, planche), lastre en kg y mantenimiento de barras/paralelas',
    primaryLabel: 'Atleta / Estación / Skill',
    primaryPlaceholder: 'Ej: Muscle-Up estricto · Barra alta 2',
    secondaryLabel: 'Progresión / Bandas / Técnica',
    secondaryPlaceholder: 'Ej: Fase excéntrica + 3x4 negativas con control escapular',
    metricLabel: 'Lastre / Marca (kg)',
    metricUnit: 'kg',
    defaultMetric: 0,
    statuses: ['En Progresión', 'Dominado', 'Competencia'],
    presets: ['Muscle-Up', 'Front Lever', 'Planche / Handstand', 'Dominadas Lastradas'],
    checklist: [
      'Magnesio y colchoneta de seguridad listos',
      'Fijaciones y agarre de barra inspeccionados',
      'Entrada en calor de hombros y muñecas completa',
    ],
    ctaLabel: 'Guardar Progresión',
  },
  cal_parkour_ocr_circuitos: {
    layout: 'matrix_grid',
    accent: 'rose',
    areaLabel: 'Área 116 · Calistenia, Parkour & OCR',
    title: 'Circuitos Parkour, OCR & Pruebas de Obstáculos',
    subtitle:
      'Tiempos parciales por obstáculo, inspección de cajones/cuerdas/muros y registro de penalizaciones en carreras OCR',
    primaryLabel: 'Circuito / Obstáculo',
    primaryPlaceholder: 'Ej: Pasamanos Monkey Bars + Muro 2.4 m',
    secondaryLabel: 'Categoría / Dificultad / Penalidad',
    secondaryPlaceholder: 'Ej: Avanzado · 15 burpees por falla de agarre',
    metricLabel: 'Tiempo Objetivo (seg)',
    metricUnit: 'seg',
    defaultMetric: 120,
    statuses: ['Habilitado', 'En Prueba', 'Mantenimiento'],
    presets: ['Speed Parkour', 'Muro & Escalada', 'Soga / Suspensión', 'Circuito OCR 5K'],
    checklist: [
      'Colchonetas y superficies antideslizantes revisadas',
      'Altura y anclaje de obstáculos verificados',
      'Zona de caída despejada de público',
    ],
    ctaLabel: 'Registrar Circuito',
  },

  // === Área 117: Ludoteca Deportiva y Guardería para Familias ===
  lud_turnos_sala_juegos: {
    layout: 'pass_qr_cards',
    accent: 'violet',
    areaLabel: 'Área 117 · Ludoteca & Guardería',
    title: 'Turnos de Ludoteca, Cupos por Edad & Check-In',
    subtitle:
      'Reserva simultánea mientras los padres entrenan, control de ratio cuidador/niño, edad y pulsera identificatoria QR',
    primaryLabel: 'Niño/a · Grupo Etario',
    primaryPlaceholder: 'Ej: Sofía M. (5 años) · Sala Peques',
    secondaryLabel: 'Adulto en Sede / Clase Simultánea',
    secondaryPlaceholder: 'Ej: Madre en Pilates Reformer 18:00 · Tel. urgente',
    metricLabel: 'Duración Turno (min)',
    metricUnit: 'min',
    defaultMetric: 60,
    statuses: ['En Sala', 'Reservado', 'Retirado'],
    presets: ['Sala 2–4 años', 'Sala 5–7 años', 'Espacio 8–10 años', 'Turno Sábado'],
    checklist: [
      'Ratio cuidador/niño dentro del límite permitido',
      'Pulsera QR emparejada con adulto responsable',
      'Adulto permanece dentro de las instalaciones',
    ],
    ctaLabel: 'Registrar Ingreso',
  },
  lud_retiro_seguridad_talleres: {
    layout: 'checklist_onboarding',
    accent: 'teal',
    areaLabel: 'Área 117 · Ludoteca & Guardería',
    title: 'Retiro Autorizado, Alergias & Talleres Lúdicos',
    subtitle:
      'Nómina de personas autorizadas con DNI, alertas de alergias/medicaciones y cronograma de talleres creativos',
    primaryLabel: 'Actividad / Menor / Autorizado',
    primaryPlaceholder: 'Ej: Taller Psicomotricidad · Turno 17:30',
    secondaryLabel: 'Observaciones / Alergias / DNI Retiro',
    secondaryPlaceholder: 'Ej: Sin maní ni lácteos · Retira tía DNI 33.445.566',
    metricLabel: 'Cupo de Niños',
    metricUnit: 'niños',
    defaultMetric: 12,
    statuses: ['Verificado', 'Con Alerta', 'Cerrado'],
    presets: ['Retiro con DNI', 'Alerta Alergia', 'Juegos Cooperativos', 'Arte & Lectura'],
    checklist: [
      'Autorización firmada por tutor legal',
      'Ficha de alergias visible para el equipo de sala',
      'Material lúdico desinfectado antes de la sesión',
    ],
    ctaLabel: 'Guardar Ficha / Taller',
  },

  // === Área 118: Radio del Club, Podcast y Biblioteca Deportiva ===
  rad_radio_podcast_cabina: {
    layout: 'kanban_lanes',
    accent: 'indigo',
    areaLabel: 'Área 118 · Radio, Podcast & Biblioteca',
    title: 'Cabina de Radio, Podcasts & Grilla de Episodios',
    subtitle:
      'Planificación de programas en vivo, episodios grabados, guiones, invitados del club, menciones y métricas de escucha',
    primaryLabel: 'Programa / Episodio',
    primaryPlaceholder: 'Ej: Ep. 42 · Previa Clásico & Voces Juveniles',
    secondaryLabel: 'Invitados / Plataforma / Duración',
    secondaryPlaceholder: 'Ej: DT Primera + Capitana · Spotify/YouTube · 45 min',
    metricLabel: 'Oyentes / Reproducciones',
    metricUnit: 'plays',
    defaultMetric: 0,
    statuses: ['En Guion', 'Grabado / Edición', 'Publicado'],
    presets: ['Podcast Semanal', 'Transmisión Radio', 'Entrevista Ídolo', 'Especial Formativas'],
    checklist: [
      'Guion y preguntas revisados con prensa',
      'Audio normalizado y cortinas del club cargadas',
      'Autorización de imagen/voz firmada si hay menores',
    ],
    ctaLabel: 'Guardar Episodio',
  },
  rad_biblioteca_hemeroteca: {
    layout: 'split_inspector',
    accent: 'emerald',
    areaLabel: 'Área 118 · Radio, Podcast & Biblioteca',
    title: 'Biblioteca Deportiva, Revistas & Hemeroteca',
    subtitle:
      'Catálogo de libros de entrenamiento y gestión, revistas históricas del club, préstamos a socios y archivo digital',
    primaryLabel: 'Título / Autor / Edición',
    primaryPlaceholder: 'Ej: Periodización Táctica Aplicada · Año 2024',
    secondaryLabel: 'Ubicación / Socio Prestatario / Vence',
    secondaryPlaceholder: 'Ej: Estante B3 · Prestado a Prof. Ruiz · Vence 30/12',
    metricLabel: 'Ejemplares / Copias',
    metricUnit: 'ej.',
    defaultMetric: 1,
    statuses: ['Disponible', 'Prestado', 'Digitalizado'],
    presets: ['Libro Técnico DT', 'Ciencias del Deporte', 'Revista Histórica', 'Tesis / Manual'],
    checklist: [
      'Código de inventario pegado en portada',
      'Condición física de encuadernación registrada',
      'Comprobante de préstamo firmado por socio',
    ],
    ctaLabel: 'Registrar Ejemplar',
  },

  // === Área 119: Elecciones, Padrón Electoral y Asambleas ===
  ele_padron_mesas_junta: {
    layout: 'interactive_calculator',
    accent: 'emerald',
    areaLabel: 'Área 119 · Elecciones & Padrón',
    title: 'Junta Electoral, Padrón Habilitado & Mesas',
    subtitle:
      'Control de requisitos estatutarios (antigüedad y cuota al día), padrón provisorio/definitivo, impugnaciones y mesas',
    primaryLabel: 'Mesa / Rango de Padrón',
    primaryPlaceholder: 'Ej: Mesa 03 · Socios N.º 1201 a 1800',
    secondaryLabel: 'Presidente de Mesa / Sede / Horario',
    secondaryPlaceholder: 'Ej: Salón Principal · 09:00 a 18:00 hs · Fiscalización activa',
    metricLabel: 'Socios Habilitados',
    metricUnit: 'socios',
    defaultMetric: 0,
    statuses: ['Provisorio', 'Definitivo', 'Observado'],
    presets: ['Padrón Activos', 'Padrón Vitalicios', 'Impugnación', 'Mesa Electoral'],
    checklist: [
      'Antigüedad mínima estatutaria verificada',
      'Cuota societaria al día al corte electoral',
      'Publicación en cartelera y web en plazo legal',
    ],
    ctaLabel: 'Registrar Mesa / Corte',
  },
  ele_listas_escrutinio_actas: {
    layout: 'voting_poll_board',
    accent: 'sky',
    areaLabel: 'Área 119 · Elecciones & Padrón',
    title: 'Listas Oficializadas, Boletas & Escrutinio',
    subtitle:
      'Avales presentados, oficialización de listas, fiscales por mesa, escrutinio provisorio/definitivo y actas firmadas',
    primaryLabel: 'Lista / Agrupación / Mesa',
    primaryPlaceholder: 'Ej: Lista Azul · Renovación Deportiva',
    secondaryLabel: 'Apoderado / Avales / Estado Legal',
    secondaryPlaceholder: 'Ej: 185 avales válidos · Boleta color aprobada',
    metricLabel: 'Votos / Avales',
    metricUnit: 'votos',
    defaultMetric: 0,
    statuses: ['Presentada', 'Oficializada', 'Escrutada'],
    presets: ['Avales Lista', 'Fiscalización Mesa', 'Escrutinio Provisorio', 'Acta Definitiva'],
    checklist: [
      'Nómina completa de candidatos sin incompatibilidades',
      'Avales mínimos verificados contra padrón definitivo',
      'Acta de cierre firmada por junta y fiscales',
    ],
    ctaLabel: 'Registrar Lista / Acta',
  },

  // === Área 120: Buceo Deportivo, Apnea y Actividades Subacuáticas ===
  buc_equipos_compresor_tanques: {
    layout: 'meter_bars',
    accent: 'cyan',
    areaLabel: 'Área 120 · Buceo & Subacuáticas',
    title: 'Compresor, Cilindros & Bitácora de Equipos',
    subtitle:
      'Carga de aire/nitrox, pruebas hidráulicas de tanques, inspección visual, reguladores, chalecos BCD y mantenimiento',
    primaryLabel: 'Cilindro / Regulador / Chaleco',
    primaryPlaceholder: 'Ej: Tanque Aluminio 12L #08 · Nitrox 32%',
    secondaryLabel: 'Próxima Prueba Hidráulica / Service',
    secondaryPlaceholder: 'Ej: Vence Prueba H. 08/2027 · Carga 200 bar OK',
    metricLabel: 'Presión de Carga (bar)',
    metricUnit: 'bar',
    defaultMetric: 200,
    statuses: ['Apto Inmersión', 'Service Próximo', 'Fuera de Servicio'],
    presets: ['Carga Aire 200 bar', 'Mezcla Nitrox', 'Prueba Hidráulica', 'Service Regulador'],
    checklist: [
      'Válvula y O-ring revisados antes de carga',
      'Inspección visual interna vigente',
      'Etiqueta de mezcla y análisis O₂ confirmados',
    ],
    ctaLabel: 'Registrar Equipo',
  },
  buc_salidas_tablas_certificaciones: {
    layout: 'interactive_calculator',
    accent: 'teal',
    areaLabel: 'Área 120 · Buceo & Subacuáticas',
    title: 'Certificaciones, Bitácora de Inmersiones & Seguridad',
    subtitle:
      'Niveles Open Water/Advanced/Rescue, profundidades, tiempos de fondo, apnea, consumo SAC y plan de emergencia',
    primaryLabel: 'Salida / Buzo / Sitio',
    primaryPlaceholder: 'Ej: Práctica Piscina Profunda · Nivel Open Water',
    secondaryLabel: 'Compañero / Guía / Condiciones',
    secondaryPlaceholder: 'Ej: Visibilidad 10m · Temp. 24°C · Parada seguridad 5m/3min',
    metricLabel: 'Profundidad Máxima (m)',
    metricUnit: 'm',
    defaultMetric: 12,
    statuses: ['Planificada', 'Completada', 'Suspendida'],
    presets: ['Bautismo Piscina', 'Open Water', 'Apnea Estática/Dinámica', 'Rescate & O2'],
    checklist: [
      'Chequeo de compañero (BWRAF) ejecutado',
      'Certificación médica hiperbárica/apto al día',
      'Plan de oxígeno y contacto de emergencia listos',
    ],
    ctaLabel: 'Registrar Inmersión',
  },
};

export function isCommunityUtilityExpansionModule(moduleId: string): boolean {
  return moduleId in COMMUNITY_UTILITY_EXPANSION_SPECS;
}

export const CommunityUtilityExpansionModuleRenderer: React.FC<{
  moduleId: string;
  isDark: boolean;
}> = ({ moduleId, isDark }) => {
  const { activeInstitution } = useSportPro();
  const spec = COMMUNITY_UTILITY_EXPANSION_SPECS[moduleId];
  const [items, setItems] = useScopedState<UnifiedDomainRecord[]>(
    `${activeInstitution.id}_cuexp_${moduleId}`,
    []
  );

  // Interactive calculator state: Parking Revenue (est_cocheras_abonos)
  const [parkTotal, setParkTotal] = useState(120);
  const [parkUsed, setParkUsed] = useState(86);
  const [parkFee, setParkFee] = useState(32000);

  // Interactive calculator state: Calisthenics Relative Strength (cal_barras_progresiones)
  const [calBodyWeight, setCalBodyWeight] = useState(74);
  const [calAddedWeight, setCalAddedWeight] = useState(20);
  const [calReps, setCalReps] = useState(5);

  // Interactive calculator state: Election Quorum (ele_padron_mesas_junta)
  const [eleTotal, setEleTotal] = useState(2400);
  const [eleEligible, setEleEligible] = useState(1820);
  const [eleVotes, setEleVotes] = useState(960);

  // Interactive calculator state: Diving SAC / Air Time (buc_salidas_tablas_certificaciones)
  const [divDepth, setDivDepth] = useState(15);
  const [divTankLiters, setDivTankLiters] = useState(12);
  const [divStartBar, setDivStartBar] = useState(200);
  const [divReserveBar, setDivReserveBar] = useState(50);
  const [divSac, setDivSac] = useState(18);

  if (!spec) return null;

  const panelCls = isDark
    ? 'bg-slate-900/70 border-white/10 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const inputCls = isDark
    ? 'bg-slate-950 border-white/15 text-slate-100'
    : 'bg-slate-50 border-slate-300 text-slate-900';

  const renderCalculator = (): React.ReactNode => {
    if (moduleId === 'est_cocheras_abonos') {
      const occPct = parkTotal > 0 ? Math.min(100, (parkUsed / parkTotal) * 100) : 0;
      const monthlyRevenue = parkUsed * parkFee;
      const freeSpots = Math.max(0, parkTotal - parkUsed);
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${panelCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Car className="w-4 h-4 text-cyan-500" />
              Calculadora de Ocupación e Ingreso Mensual de Cocheras
            </h3>
            <span className="text-xs font-mono font-bold text-cyan-600 dark:text-cyan-400">
              Ocupación: {occPct.toFixed(1)}% · Libres: {freeSpots} · {formatARS(monthlyRevenue)}/mes
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                Plazas Totales
              </label>
              <input
                type="number"
                min={0}
                value={parkTotal}
                onChange={(e) => setParkTotal(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                Plazas Abonadas / Ocupadas
              </label>
              <input
                type="number"
                min={0}
                value={parkUsed}
                onChange={(e) => setParkUsed(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                Valor Abono Mensual (ARS$)
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={parkFee}
                onChange={(e) => setParkFee(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
          </div>
        </section>
      );
    }

    if (moduleId === 'cal_barras_progresiones') {
      const totalLoad = calBodyWeight + calAddedWeight;
      const epley1RM = calReps > 1 ? totalLoad * (1 + calReps / 30) : totalLoad;
      const addedPct = calBodyWeight > 0 ? (calAddedWeight / calBodyWeight) * 100 : 0;
      const rmPct = calBodyWeight > 0 ? (epley1RM / calBodyWeight) * 100 : 0;
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${panelCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Dumbbell className="w-4 h-4 text-amber-500" />
              Calculadora de Fuerza Relativa & 1RM Estimado (Epley)
            </h3>
            <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400">
              Lastre: {addedPct.toFixed(1)}% PC · 1RM Est.: {epley1RM.toFixed(1)} kg ({rmPct.toFixed(0)}% PC)
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                Peso Corporal (kg)
              </label>
              <input
                type="number"
                min={20}
                value={calBodyWeight}
                onChange={(e) => setCalBodyWeight(Math.max(1, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                Lastre Adicional (kg)
              </label>
              <input
                type="number"
                min={0}
                value={calAddedWeight}
                onChange={(e) => setCalAddedWeight(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                Repeticiones Estrictas
              </label>
              <input
                type="number"
                min={1}
                value={calReps}
                onChange={(e) => setCalReps(Math.max(1, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
          </div>
        </section>
      );
    }

    if (moduleId === 'ele_padron_mesas_junta') {
      const eligiblePct = eleTotal > 0 ? (eleEligible / eleTotal) * 100 : 0;
      const turnoutPct = eleEligible > 0 ? (eleVotes / eleEligible) * 100 : 0;
      const quorumOk = eleEligible > 0 && eleVotes >= Math.ceil(eleEligible / 2);
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${panelCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Vote className="w-4 h-4 text-emerald-500" />
              Simulador de Quórum & Participación Electoral
            </h3>
            <span
              className={`text-xs font-mono font-bold ${
                quorumOk ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              Habilitados: {eligiblePct.toFixed(1)}% · Participación: {turnoutPct.toFixed(1)}% ·{' '}
              {quorumOk ? 'Quórum Legal OK' : 'Debajo del 50%'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                Padrón Total Socios
              </label>
              <input
                type="number"
                min={0}
                value={eleTotal}
                onChange={(e) => setEleTotal(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                Socios Habilitados (Cuota al Día)
              </label>
              <input
                type="number"
                min={0}
                value={eleEligible}
                onChange={(e) => setEleEligible(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                Votos Emitidos
              </label>
              <input
                type="number"
                min={0}
                value={eleVotes}
                onChange={(e) => setEleVotes(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
          </div>
        </section>
      );
    }

    if (moduleId === 'buc_salidas_tablas_certificaciones') {
      const ata = 1 + divDepth / 10;
      const usableBar = Math.max(0, divStartBar - divReserveBar);
      const usableLiters = usableBar * divTankLiters;
      const rateAtDepth = Math.max(1, divSac * ata);
      const estMinutes = usableLiters / rateAtDepth;
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${panelCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Gauge className="w-4 h-4 text-teal-500" />
              Calculadora de Aire Útil & Autonomía Estimada (SAC)
            </h3>
            <span className="text-xs font-mono font-bold text-teal-600 dark:text-teal-400">
              {ata.toFixed(1)} ATA · Aire útil: {usableLiters.toFixed(0)} L · Autonomía: ~{estMinutes.toFixed(0)} min
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                Profundidad (m)
              </label>
              <input
                type="number"
                min={1}
                value={divDepth}
                onChange={(e) => setDivDepth(Math.max(1, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                Cilindro (L)
              </label>
              <input
                type="number"
                min={5}
                value={divTankLiters}
                onChange={(e) => setDivTankLiters(Math.max(1, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                Inicio (bar)
              </label>
              <input
                type="number"
                min={50}
                value={divStartBar}
                onChange={(e) => setDivStartBar(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                Reserva (bar)
              </label>
              <input
                type="number"
                min={20}
                value={divReserveBar}
                onChange={(e) => setDivReserveBar(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                SAC (L/min)
              </label>
              <input
                type="number"
                min={8}
                value={divSac}
                onChange={(e) => setDivSac(Math.max(1, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
          </div>
        </section>
      );
    }

    return null;
  };

  return (
    <DomainTemplateShell
      moduleId={moduleId}
      spec={spec}
      items={items}
      setItems={setItems}
      isDark={isDark}
      customInteractivePanel={renderCalculator()}
    />
  );
};
