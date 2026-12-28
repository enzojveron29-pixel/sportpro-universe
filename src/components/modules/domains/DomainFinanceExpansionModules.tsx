import React, { useState } from 'react';
import {
  Calculator,
  Landmark,
  PiggyBank,
  TrendingUp,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import {
  DomainTemplateShell,
  UnifiedDomainRecord,
  UnifiedModuleSpec,
} from '../shared/DomainTemplateViews';
import { formatARS, useScopedState } from './domainUtils';

export const FINANCE_EXPANSION_SPECS: Record<string, UnifiedModuleSpec> = {
  // === Expansión dentro de Área 9: Administración y Finanzas ===
  flujo_caja_proyectado: {
    layout: 'interactive_calculator',
    accent: 'emerald',
    areaLabel: 'Área 9 · Administración y Finanzas',
    title: 'Flujo de Caja Proyectado & Escenarios',
    subtitle: 'Proyección semanal/mensual de liquidez en ARS$, ingresos estimados, egresos comprometidos y saldo final',
    primaryLabel: 'Período / Escenario',
    primaryPlaceholder: 'Ej: Semana 1–4 · Escenario Base',
    secondaryLabel: 'Supuestos / Detalle',
    secondaryPlaceholder: 'Ej: Ingreso cuotas 92% · Pago servicios y sueldos',
    metricLabel: 'Saldo Neto Proyectado (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['Escenario Base', 'Conservador', 'Optimista'],
    presets: ['Flujo Semanal', 'Flujo Mensual', 'Escenario Estrés', 'Cierre Trimestre'],
    checklist: ['Saldo inicial bancario conciliado', 'Vencimientos fijos cargados', 'Cobranzas proyectadas ajustadas por mora'],
    ctaLabel: 'Guardar Proyección',
  },
  cobranzas_mora_recupero: {
    layout: 'kanban_lanes',
    accent: 'amber',
    areaLabel: 'Área 9 · Administración y Finanzas',
    title: 'Cobranzas, Mora & Recupero de Cartera',
    subtitle: 'Seguimiento de deuda por antigüedad (30/60/90+ días), convenios de pago, débito automático y recupero',
    primaryLabel: 'Socio / Grupo / Cartera',
    primaryPlaceholder: 'Ej: Cartera 31–60 días · Categoría Juveniles',
    secondaryLabel: 'Gestión / Plan de Pago',
    secondaryPlaceholder: 'Ej: Refinanciación en 3 cuotas con adhesión a débito',
    metricLabel: 'Monto Gestionado (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['En Gestión', 'Convenio Firmado', 'Recuperado'],
    presets: ['Mora 30 Días', 'Mora 60 Días', 'Mora 90+ Días', 'Plan Refinanciación'],
    checklist: ['Notificación previa enviada', 'Convenio firmado registrado', 'Alta de débito automático verificada'],
    ctaLabel: 'Registrar Gestión',
  },
  centros_costo_rentabilidad: {
    layout: 'comparison_table',
    accent: 'sky',
    areaLabel: 'Área 9 · Administración y Finanzas',
    title: 'Centros de Costo & Prorrateos',
    subtitle: 'Asignación clara de costos directos e indirectos por disciplina, sede, torneo o unidad de negocio',
    primaryLabel: 'Centro de Costo',
    primaryPlaceholder: 'Ej: CC-104 · Natación Sede Central',
    secondaryLabel: 'Criterio de Prorrateo / Rubro',
    secondaryPlaceholder: 'Ej: 35% energía y climatización · Horas piscina',
    metricLabel: 'Costo Asignado (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['Presupuestado', 'Imputado Real', 'Revisado'],
    presets: ['Costos Directos', 'Energía y Servicios', 'Mantenimiento Sede', 'Gastos Administrativos'],
    checklist: ['Código de centro asignado', 'Base de prorrateo documentada', 'Validado con responsable de área'],
    ctaLabel: 'Imputar Costo',
  },
  inversiones_plazos_fijos: {
    layout: 'interactive_calculator',
    accent: 'teal',
    areaLabel: 'Área 9 · Administración y Finanzas',
    title: 'Inversiones, Plazos Fijos & Reservas',
    subtitle: 'Control de colocaciones financieras, fondos comunes, tasas TNA/TEA y reserva anticíclica institucional',
    primaryLabel: 'Instrumento / Entidad',
    primaryPlaceholder: 'Ej: Plazo Fijo 30 días · Banco Institucional',
    secondaryLabel: 'Condiciones / Vencimiento',
    secondaryPlaceholder: 'Ej: TNA 32% · Renovación automática capital',
    metricLabel: 'Capital / Interés (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['Colocación Activa', 'Próxima a Vencer', 'Rescatada'],
    presets: ['Plazo Fijo 30d', 'FCI Liquidez T+0', 'Reserva Obras', 'Fondo Anticíclico'],
    checklist: ['Autorización de Tesorería', 'Comprobante bancario adjunto', 'Fecha de vencimiento agendada'],
    ctaLabel: 'Registrar Inversión',
  },
  deuda_prestamos_financiamiento: {
    layout: 'interactive_calculator',
    accent: 'indigo',
    areaLabel: 'Área 9 · Administración y Finanzas',
    title: 'Préstamos, Créditos & Deuda Financiera',
    subtitle: 'Seguimiento de líneas de crédito, sistema de amortización, cuota mensual, capital/interés y vencimientos',
    primaryLabel: 'Crédito / Acreedor',
    primaryPlaceholder: 'Ej: Línea Infraestructura · Banco Ciudad',
    secondaryLabel: 'Sistema / Tasa / Cuota',
    secondaryPlaceholder: 'Ej: Francés 24 cuotas · TNA 38% · Cuota 4/24',
    metricLabel: 'Saldo / Cuota (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['Vigente', 'Cuota Próxima', 'Cancelado'],
    presets: ['Préstamo Bancario', 'Leasing Equipos', 'Financiación Proveedor', 'Aval Institucional'],
    checklist: ['Aprobado en acta directiva', 'Cuadro de marcha archivado', 'Débito de cuota fondeado'],
    ctaLabel: 'Registrar Crédito',
  },
  cierres_mensuales_contables: {
    layout: 'checklist_onboarding',
    accent: 'violet',
    areaLabel: 'Área 9 · Administración y Finanzas',
    title: 'Cierres Mensuales & Anuales Contables',
    subtitle: 'Control de hitos de cierre de período, conciliaciones obligatorias, bloqueos de caja y acta de conformidad',
    primaryLabel: 'Período / Cierre',
    primaryPlaceholder: 'Ej: Cierre Mensual · Marzo 2026',
    secondaryLabel: 'Responsable / Observaciones',
    secondaryPlaceholder: 'Ej: Tesorería y Estudio Contable · Sin diferencias',
    metricLabel: 'Avance de Control (%)',
    metricUnit: '%',
    defaultMetric: 0,
    statuses: ['Abierto', 'En Revisión', 'Cerrado'],
    presets: ['Cierre Mensual', 'Cierre Trimestral', 'Cierre Balance Anual', 'Arqueo Extraordinario'],
    checklist: [
      'Cajas diarias y chicas arqueadas',
      'Bancos y pasarelas conciliados',
      'Facturación e IVA revisados',
      'Asientos de ajuste y amortización cargados',
    ],
    ctaLabel: 'Registrar Cierre',
  },

  // === Área 101: Contabilidad General, Libros y Balances ===
  contabilidad_plan_cuentas: {
    layout: 'comparison_table',
    accent: 'indigo',
    areaLabel: 'Área 101 · Contabilidad & Balances',
    title: 'Plan de Cuentas & Rubros Contables',
    subtitle: 'Catálogo estructurado de cuentas de Activo, Pasivo, Patrimonio Neto, Ingresos y Egresos imputables',
    primaryLabel: 'Código y Cuenta',
    primaryPlaceholder: 'Ej: 4.1.01 · Ingresos por Cuotas Sociales',
    secondaryLabel: 'Rubro / Naturaleza',
    secondaryPlaceholder: 'Ej: Resultado Positivo · Imputable · Mensual',
    metricLabel: 'Saldo Acumulado (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['Activa Imputable', 'Cuenta Madre', 'Inactiva'],
    presets: ['Activo Corriente', 'Pasivo / Deudas', 'Patrimonio Neto', 'Ingresos y Egresos'],
    checklist: ['Código jerárquico único', 'Naturaleza deudor/acreedor definida', 'Centro de costo vinculado'],
    ctaLabel: 'Guardar Cuenta',
  },
  contabilidad_asientos_diario: {
    layout: 'split_inspector',
    accent: 'emerald',
    areaLabel: 'Área 101 · Contabilidad & Balances',
    title: 'Libro Diario, Asientos & Pólizas',
    subtitle: 'Carga y auditoría de asientos contables de partida doble (Debe/Haber), referencia documental y mayorización',
    primaryLabel: 'N° Asiento / Concepto',
    primaryPlaceholder: 'Ej: AS-0045 · Devengamiento Sueldos del Mes',
    secondaryLabel: 'Cuentas Debe / Haber',
    secondaryPlaceholder: 'Ej: Debe 5.1.01 Sueldos / Haber 2.1.03 Sueldos a Pagar',
    metricLabel: 'Importe Total (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['Borrador', 'Cuadrado', 'Mayorizado'],
    presets: ['Asiento Cobranza', 'Asiento Compra', 'Devengamiento Sueldos', 'Asiento Ajuste'],
    checklist: ['Partida doble Debe = Haber', 'Comprobante respaldatorio vinculado', 'Fecha dentro de período abierto'],
    ctaLabel: 'Registrar Asiento',
  },
  contabilidad_balances_resultados: {
    layout: 'meter_bars',
    accent: 'sky',
    areaLabel: 'Área 101 · Contabilidad & Balances',
    title: 'Balances Generales & Estado de Resultados',
    subtitle: 'Consolidado de situación patrimonial, comparación presupuestaria de resultados y superávit/déficit del ejercicio',
    primaryLabel: 'Línea / Estado Contable',
    primaryPlaceholder: 'Ej: Estado de Resultados · Q1 Institucional',
    secondaryLabel: 'Comparativo / Nota',
    secondaryPlaceholder: 'Ej: Activo corriente vs Pasivo corriente · Nota 4',
    metricLabel: 'Importe Consolidado (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['Preliminar', 'Aprobado CD', 'Auditado'],
    presets: ['Balance General', 'Estado de Resultados', 'Evolución Patrimonio', 'Flujo Efectivo'],
    checklist: ['Sumas y saldos cuadrados', 'Notas aclaratorias anexadas', 'Firma de contador y tesorero'],
    ctaLabel: 'Guardar Estado',
  },

  // === Área 102: Tesorería, Bancos, Cheques y Pasarelas ===
  bancos_conciliacion_extractos: {
    layout: 'split_inspector',
    accent: 'cyan',
    areaLabel: 'Área 102 · Bancos & Tesorería',
    title: 'Conciliación Bancaria & Extractos',
    subtitle: 'Cruce entre movimientos del libro banco y extracto bancario, comisiones, débitos y partidas pendientes',
    primaryLabel: 'Cuenta Bancaria / Movimiento',
    primaryPlaceholder: 'Ej: Banco Nación Cta. Cte. · Transferencia #88321',
    secondaryLabel: 'Referencia Extracto / Diferencia',
    secondaryPlaceholder: 'Ej: Débito impuesto bancario · Pendiente de imputar',
    metricLabel: 'Importe Movimiento (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['Pendiente Cruce', 'Conciliado', 'Con Diferencia'],
    presets: ['Extracto Semanal', 'Transferencia Recibida', 'Comisión Bancaria', 'Ajuste Partida'],
    checklist: ['Extracto oficial importado/verificado', 'Comisiones e impuestos registrados', 'Saldo final coincide con banco'],
    ctaLabel: 'Registrar Partida',
  },
  bancos_cheques_valores: {
    layout: 'timeline_schedule',
    accent: 'amber',
    areaLabel: 'Área 102 · Bancos & Tesorería',
    title: 'Cartera de Cheques, eCheq & Valores',
    subtitle: 'Control de vencimientos, emisión propia, recepción de terceros, endosos, depósitos y gestión de rechazos',
    primaryLabel: 'N° Cheque / eCheq · Librador',
    primaryPlaceholder: 'Ej: eCheq #450921 · Sponsor Oficial SRL',
    secondaryLabel: 'Banco / Fecha Pago / Destino',
    secondaryPlaceholder: 'Ej: Banco Galicia · Cobro 28 del mes · Depositado',
    metricLabel: 'Monto del Valor (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['En Cartera', 'Depositado / Emitido', 'Acreditado'],
    presets: ['Cheque Terceros', 'eCheq Recibido', 'Cheque Propio', 'Valor Rechazado'],
    checklist: ['Fecha de emisión y pago verificada', 'Endoso o depósito registrado', 'Comprobante de acreditación guardado'],
    ctaLabel: 'Registrar Valor',
  },
  bancos_pasarelas_cobro: {
    layout: 'comparison_table',
    accent: 'teal',
    areaLabel: 'Área 102 · Bancos & Tesorería',
    title: 'Pasarelas de Cobro, POS & Liquidaciones',
    subtitle: 'Control de lotes de Mercado Pago, tarjetas, transferencias QR, comisiones retenidas y fechas de acreditación',
    primaryLabel: 'Pasarela / Lote de Cobro',
    primaryPlaceholder: 'Ej: Mercado Pago · Liquidación Lote #214',
    secondaryLabel: 'Comisión / Plazo / Medio',
    secondaryPlaceholder: 'Ej: Comisión 3.2% · Acreditación T+2 · QR Sede',
    metricLabel: 'Neto Acreditado (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['Por Acreditar', 'Acreditado', 'Contracargo'],
    presets: ['Mercado Pago QR', 'Tarjetas Débito/Crédito', 'Débito Automático', 'Link de Pago'],
    checklist: ['Comisión y retenciones descontadas', 'Ingreso neto conciliado en banco', 'Sin contracargos abiertos'],
    ctaLabel: 'Registrar Lote',
  },

  // === Área 103: Impuestos, Facturación Electrónica y Compliance Fiscal ===
  fiscal_facturacion_electronica: {
    layout: 'split_inspector',
    accent: 'emerald',
    areaLabel: 'Área 103 · Fiscal & Impuestos',
    title: 'Facturación Electrónica, Notas & CAE',
    subtitle: 'Seguimiento de facturas A/B/C/E, notas de crédito/débito, puntos de venta, autorización CAE y envío al cliente',
    primaryLabel: 'Comprobante / Receptor',
    primaryPlaceholder: 'Ej: FC-B 0004-00001250 · Empresa Patrocinante',
    secondaryLabel: 'CAE / Vencimiento / Tipo',
    secondaryPlaceholder: 'Ej: CAE 74182930451234 · Exenta / Gravada',
    metricLabel: 'Importe Facturado (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['Borrador', 'Emitida con CAE', 'Anulada / NC'],
    presets: ['Factura B Cuotas', 'Factura A Sponsor', 'Nota de Crédito', 'Recibo X / Oficial'],
    checklist: ['CUIT/DNI y condición fiscal validada', 'CAE otorgado y archivado', 'PDF enviado al receptor'],
    ctaLabel: 'Registrar Comprobante',
  },
  fiscal_libro_iva_retenciones: {
    layout: 'comparison_table',
    accent: 'rose',
    areaLabel: 'Área 103 · Fiscal & Impuestos',
    title: 'Libro IVA, Retenciones & Percepciones',
    subtitle: 'Consolidación de IVA Compras/Ventas, certificados de retención practicados y sufridos, e Ingresos Brutos',
    primaryLabel: 'Período / Tipo de Registro',
    primaryPlaceholder: 'Ej: Retención Ganancias · Proveedor Obras SA',
    secondaryLabel: 'Alícuota / Certificado',
    secondaryPlaceholder: 'Ej: Alícuota 2% · Cert. #0012-2026',
    metricLabel: 'Impuesto / Retención (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['Registrado', 'Declarado', 'Compensado'],
    presets: ['IVA Compras', 'IVA Ventas', 'Retención SICORE', 'Percepción IIBB'],
    checklist: ['Comprobante fiscal respaldatorio', 'Certificado emitido/recibido', 'Base imponible verificada'],
    ctaLabel: 'Registrar Impuesto',
  },
  fiscal_calendario_ddjj: {
    layout: 'timeline_schedule',
    accent: 'violet',
    areaLabel: 'Área 103 · Fiscal & Impuestos',
    title: 'Calendario Fiscal, DDJJ & Exenciones',
    subtitle: 'Control de vencimientos impositivos, declaraciones juradas mensuales/anuales y vigencia de certificados de exención',
    primaryLabel: 'Obligación / DDJJ',
    primaryPlaceholder: 'Ej: DDJJ IVA & F.931 Cargas Sociales',
    secondaryLabel: 'Organismo / Fecha Vencimiento',
    secondaryPlaceholder: 'Ej: ARCA / Rentas · Vence día 18 del mes',
    metricLabel: 'Monto Estimado (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['Próximo Vencimiento', 'Presentado', 'Pagado'],
    presets: ['DDJJ Mensual', 'F.931 Cargas Sociales', 'Renovación Exención', 'Tasas Municipales'],
    checklist: ['Borrador revisado por contador', 'Acuse de recibo descargado', 'VEP / Pago registrado'],
    ctaLabel: 'Agendar Obligación',
  },

  // === Área 104: Control de Costos, Rentabilidad y KPIs Financieros ===
  costos_disciplina_margen: {
    layout: 'meter_bars',
    accent: 'sky',
    areaLabel: 'Área 104 · Costos & Rentabilidad',
    title: 'Rentabilidad por Disciplina, Sede & Actividad',
    subtitle: 'Comparativa de ingresos propios frente a costos directos e indirectos para medir margen de contribución',
    primaryLabel: 'Disciplina / Sede / Programa',
    primaryPlaceholder: 'Ej: Tenis Escuelas · Sede Norte',
    secondaryLabel: 'Ingresos vs Costos',
    secondaryPlaceholder: 'Ej: Margen operativo positivo sobre aranceles',
    metricLabel: 'Resultado Operativo (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['Superavitaria', 'En Equilibrio', 'Déficit Controlado'],
    presets: ['Deporte Competitivo', 'Escuelas Formativas', 'Gimnasio / Fitness', 'Eventos y Campus'],
    checklist: ['Ingresos netos depurados', 'Costos de docentes e instalaciones incluidos', 'Meta trimestral asignada'],
    ctaLabel: 'Guardar Análisis',
  },
  costos_punto_equilibrio: {
    layout: 'interactive_calculator',
    accent: 'amber',
    areaLabel: 'Área 104 · Costos & Rentabilidad',
    title: 'Punto de Equilibrio & Estructura de Costos',
    subtitle: 'Cálculo exacto de socios/cuotas necesarios para cubrir costos fijos y variables con simulador en vivo',
    primaryLabel: 'Escenario / Unidad',
    primaryPlaceholder: 'Ej: Sede Principal · Temporada 2026',
    secondaryLabel: 'Cuota / Costo Fijo / Variable',
    secondaryPlaceholder: 'Ej: Break-even estimado en socios activos',
    metricLabel: 'Cuotas Mínimas Equilibrio',
    metricUnit: 'socios',
    defaultMetric: 0,
    statuses: ['Por Debajo', 'En Equilibrio', 'Con Margen'],
    presets: ['Sede Principal', 'Nueva Disciplina', 'Colonia Verano', 'Torneo Anual'],
    checklist: ['Costos fijos actualizados', 'Costo variable por socio estimado', 'Margen de seguridad revisado'],
    ctaLabel: 'Guardar Escenario',
  },
  costos_kpis_ebitda: {
    layout: 'comparison_table',
    accent: 'indigo',
    areaLabel: 'Área 104 · Costos & Rentabilidad',
    title: 'Tablero de KPIs Financieros, EBITDA & Ratios',
    subtitle: 'Indicadores ejecutivos de liquidez corriente, margen EBITDA, tasa de morosidad, ARPU por socio y solvencia',
    primaryLabel: 'KPI / Ratio Financiero',
    primaryPlaceholder: 'Ej: Liquidez Corriente · Q1',
    secondaryLabel: 'Meta vs Real / Tendencia',
    secondaryPlaceholder: 'Ej: Objetivo >= 1.5x · Revisión mensual',
    metricLabel: 'Valor Indicador (%)',
    metricUnit: '%',
    defaultMetric: 0,
    statuses: ['En Meta', 'Alerta Seguimiento', 'Fuera de Rango'],
    presets: ['Margen EBITDA %', 'Tasa Morosidad %', 'Liquidez Corriente', 'Cobertura Costos %'],
    checklist: ['Fórmula homologada por dirección', 'Fuente de datos conciliada', 'Plan de acción si desvía'],
    ctaLabel: 'Registrar KPI',
  },

  // === Área 105: Nómina, Liquidación de Sueldos y Honorarios ===
  nomina_liquidacion_sueldos: {
    layout: 'split_inspector',
    accent: 'emerald',
    areaLabel: 'Área 105 · Nómina & Honorarios',
    title: 'Liquidación de Sueldos, Cargas & Recibos',
    subtitle: 'Gestión de períodos salariales, haberes brutos/netos, aportes y contribuciones patronales, y pago bancario',
    primaryLabel: 'Período / Sector / Legajo',
    primaryPlaceholder: 'Ej: Nómina Planta Permanente · Marzo 2026',
    secondaryLabel: 'Conceptos / Cargas Sociales',
    secondaryPlaceholder: 'Ej: Sueldo neto + aportes F.931 + obra social',
    metricLabel: 'Neto / Total Liquidado (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['En Liquidación', 'Aprobada', 'Pagada'],
    presets: ['Planta Permanente', 'Jornales / Turnos', 'Cargas Patronales', 'Liquidación Final'],
    checklist: ['Novedades de asistencia cargadas', 'Recibos firmados digitalmente', 'Acreditación bancaria confirmada'],
    ctaLabel: 'Guardar Liquidación',
  },
  nomina_honorarios_staff: {
    layout: 'kanban_lanes',
    accent: 'sky',
    areaLabel: 'Área 105 · Nómina & Honorarios',
    title: 'Honorarios de Profesores, DT & Arbitraje',
    subtitle: 'Cálculo y aprobación de honorarios por hora cátedra, partido dirigido o terna arbitral con factura vinculada',
    primaryLabel: 'Profesional / Concepto',
    primaryPlaceholder: 'Ej: Prof. Categoría U17 · 48 horas cátedra',
    secondaryLabel: 'Factura / Comprobante / Fecha',
    secondaryPlaceholder: 'Ej: FC-C 0001-00000312 · Pago transferencia',
    metricLabel: 'Importe Honorarios (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['Pendiente Factura', 'Aprobado Pago', 'Abonado'],
    presets: ['Horas Cátedra', 'Cuerpo Técnico DT', 'Terna Arbitral', 'Profesional Salud'],
    checklist: ['Asistencia/horas certificadas', 'Factura válida recibida', 'Comprobante de transferencia adjunto'],
    ctaLabel: 'Registrar Honorario',
  },
  nomina_anticipos_cargas: {
    layout: 'timeline_schedule',
    accent: 'amber',
    areaLabel: 'Área 105 · Nómina & Honorarios',
    title: 'Anticipos, Premios, Vacaciones & Aportes',
    subtitle: 'Control de adelantos a descontar en recibo, premios deportivos, provisiones de aguinaldo (SAC) y vacaciones',
    primaryLabel: 'Persona / Concepto',
    primaryPlaceholder: 'Ej: Provisión SAC 1er Semestre · Personal Sede',
    secondaryLabel: 'Descuento / Fecha Pago',
    secondaryPlaceholder: 'Ej: Cuota 1/2 a descontar en liquidación próxima',
    metricLabel: 'Monto Provisionado (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['Solicitado', 'Aprobado', 'Liquidado'],
    presets: ['Anticipo Sueldo', 'Premio Objetivo', 'Provisión SAC', 'Vacaciones'],
    checklist: ['Autorización de Dirección', 'Imputado en liquidación mensual', 'Recibo o comprobante archivado'],
    ctaLabel: 'Registrar Novedad',
  },

  // === Área 106: Auditoría Contable, Obras y Financiamiento ===
  auditoria_comprobantes_control: {
    layout: 'split_inspector',
    accent: 'rose',
    areaLabel: 'Área 106 · Auditoría & Obras',
    title: 'Auditoría de Comprobantes & Control Interno',
    subtitle: 'Revisión por muestreo de comprobantes, órdenes de compra, firmas autorizantes y remediación de hallazgos',
    primaryLabel: 'Hallazgo / Comprobante Auditado',
    primaryPlaceholder: 'Ej: Muestra #18 · Orden de Compra Mantenimiento',
    secondaryLabel: 'Observación / Riesgo / Acción',
    secondaryPlaceholder: 'Ej: Falta segunda cotización · Solicitar respaldo',
    metricLabel: 'Monto Revisado (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['En Revisión', 'Observado', 'Validado OK'],
    presets: ['Muestreo Caja', 'Auditoría Compras', 'Control Firmas', 'Revisión Viáticos'],
    checklist: ['Factura original verificada', 'Cumple límite de autorización', 'Coincide con registro contable'],
    ctaLabel: 'Registrar Hallazgo',
  },
  auditoria_comision_revisora: {
    layout: 'checklist_onboarding',
    accent: 'indigo',
    areaLabel: 'Área 106 · Auditoría & Obras',
    title: 'Dictámenes & Comisión Revisora de Cuentas',
    subtitle: 'Gestión de informes periódicos de la comisión revisora, observaciones de balance y actas de conformidad',
    primaryLabel: 'Informe / Período Revisado',
    primaryPlaceholder: 'Ej: Dictamen Trimestral · Ejercicio 2026',
    secondaryLabel: 'Integrantes / Conclusión',
    secondaryPlaceholder: 'Ej: Dictamen favorable con recomendación de stock',
    metricLabel: 'Conformidad (%)',
    metricUnit: '%',
    defaultMetric: 0,
    statuses: ['Borrador Informe', 'Presentado CD', 'Aprobado Asamblea'],
    presets: ['Dictamen Trimestral', 'Revisión Arqueos', 'Informe Anual', 'Seguimiento Recomendaciones'],
    checklist: [
      'Libros contables rubricados al día',
      'Conciliaciones bancarias examinadas',
      'Inventario patrimonial verificado',
      'Acta firmada por revisores de cuentas',
    ],
    ctaLabel: 'Guardar Dictamen',
  },
  obras_fondos_subsidios: {
    layout: 'meter_bars',
    accent: 'teal',
    areaLabel: 'Área 106 · Auditoría & Obras',
    title: 'Fondos de Obras, Subsidios & Amortizaciones',
    subtitle: 'Control de fondos específicos para infraestructura, rendición de subsidios, bonos contribución y amortización',
    primaryLabel: 'Obra / Subsidio / Fondo',
    primaryPlaceholder: 'Ej: Iluminación LED Cancha Auxiliar · Subsidio',
    secondaryLabel: 'Etapa / Rendición / Plazo',
    secondaryPlaceholder: 'Ej: Certificado avance 60% · Rendición pendiente',
    metricLabel: 'Fondo Asignado (ARS$)',
    metricUnit: 'ARS',
    defaultMetric: 0,
    statuses: ['Fondo Recibido', 'En Ejecución', 'Rendido OK'],
    presets: ['Subsidio Estatal', 'Bono Contribución', 'Obra Infraestructura', 'Amortización Bienes'],
    checklist: ['Cuenta afectada identificada', 'Certificados de obra adjuntos', 'Rendición formal presentada'],
    ctaLabel: 'Registrar Fondo',
  },
};

export function isFinanceExpansionModule(moduleId: string): boolean {
  return moduleId in FINANCE_EXPANSION_SPECS;
}

export const FinanceExpansionModuleRenderer: React.FC<{
  moduleId: string;
  isDark?: boolean;
}> = ({ moduleId, isDark = false }) => {
  const { activeInstitution } = useSportPro();
  const spec = FINANCE_EXPANSION_SPECS[moduleId];
  const storageKey = `sp_fin_ext_${activeInstitution.id}_${moduleId}`;
  const [items, setItems] = useScopedState<UnifiedDomainRecord[]>(storageKey, []);

  // Estados de simuladores interactivos (sin datos ficticios precargados)
  const [cfOpening, setCfOpening] = useState(0);
  const [cfInflows, setCfInflows] = useState(0);
  const [cfOutflows, setCfOutflows] = useState(0);
  const [cfReserve, setCfReserve] = useState(0);

  const [invCapital, setInvCapital] = useState(0);
  const [invTna, setInvTna] = useState(0);
  const [invDays, setInvDays] = useState(30);

  const [loanAmount, setLoanAmount] = useState(0);
  const [loanTna, setLoanTna] = useState(0);
  const [loanInstallments, setLoanInstallments] = useState(12);

  const [beFixed, setBeFixed] = useState(0);
  const [bePrice, setBePrice] = useState(0);
  const [beVarCost, setBeVarCost] = useState(0);

  if (!spec) return null;

  const quickSaveFromCalculator = (
    primary: string,
    secondary: string,
    metric: number,
    status: string
  ) => {
    const rec: UnifiedDomainRecord = {
      id: `fin_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      primary,
      secondary,
      metric: Number.isFinite(metric) ? Math.round(metric * 100) / 100 : 0,
      status,
      checkedSteps: [],
      createdAt: new Date().toLocaleDateString('es-AR'),
    };
    setItems((prev) => [rec, ...prev]);
  };

  const panelCls = isDark
    ? 'bg-slate-900/75 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const inputCls = isDark
    ? 'bg-slate-950 border-slate-700 text-slate-100'
    : 'bg-slate-50 border-slate-300 text-slate-900';

  const renderCalculator = () => {
    if (moduleId === 'flujo_caja_proyectado') {
      const net = cfOpening + cfInflows - cfOutflows;
      const available = net - cfReserve;
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${panelCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-500" />
              <h3 className="text-sm font-semibold">
                Simulador de Liquidez · Saldo Neto: {formatARS(net)} · Libre: {formatARS(available)}
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSaveFromCalculator(
                  `Proyección Flujo · Neto ${formatARS(net)}`,
                  `Inicial ${formatARS(cfOpening)} + Ingresos ${formatARS(cfInflows)} - Egresos ${formatARS(cfOutflows)} (Reserva ${formatARS(cfReserve)})`,
                  net,
                  net >= cfReserve ? spec.statuses[0] : spec.statuses[1]
                )
              }
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              Guardar en Proyecciones
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {[
              { label: 'Saldo Inicial ARS$', val: cfOpening, set: setCfOpening },
              { label: 'Ingresos Estimados ARS$', val: cfInflows, set: setCfInflows },
              { label: 'Egresos Comprometidos ARS$', val: cfOutflows, set: setCfOutflows },
              { label: 'Reserva Mínima ARS$', val: cfReserve, set: setCfReserve },
            ].map((f) => (
              <div key={f.label}>
                <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">{f.label}</label>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={f.val}
                  onChange={(e) => f.set(Math.max(0, Number(e.target.value)))}
                  className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
                />
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (moduleId === 'inversiones_plazos_fijos') {
      const interest = invCapital * (invTna / 100) * (invDays / 365);
      const total = invCapital + interest;
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${panelCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PiggyBank className="w-4 h-4 text-teal-500" />
              <h3 className="text-sm font-semibold">
                Cálculo Plazo Fijo · Interés: {formatARS(interest)} · Total: {formatARS(total)}
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSaveFromCalculator(
                  `Colocación ${invDays}d · TNA ${invTna}%`,
                  `Capital ${formatARS(invCapital)} + Interés ${formatARS(interest)} = Total ${formatARS(total)}`,
                  total,
                  spec.statuses[0]
                )
              }
              className="px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
            >
              Guardar Colocación
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Capital ARS$</label>
              <input
                type="number"
                min={0}
                step={10000}
                value={invCapital}
                onChange={(e) => setInvCapital(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">TNA (%)</label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={invTna}
                onChange={(e) => setInvTna(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Plazo (días)</label>
              <input
                type="number"
                min={1}
                step={1}
                value={invDays}
                onChange={(e) => setInvDays(Math.max(1, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
          </div>
        </section>
      );
    }

    if (moduleId === 'deuda_prestamos_financiamiento') {
      const monthlyRate = loanTna / 100 / 12;
      const n = Math.max(1, loanInstallments);
      const installment =
        loanAmount <= 0
          ? 0
          : monthlyRate === 0
          ? loanAmount / n
          : (loanAmount * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -n));
      const totalRepay = installment * n;
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${panelCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Landmark className="w-4 h-4 text-indigo-500" />
              <h3 className="text-sm font-semibold">
                Simulador Francés · Cuota: {formatARS(installment)} · Total a Devolver: {formatARS(totalRepay)}
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSaveFromCalculator(
                  `Crédito ${n} cuotas · TNA ${loanTna}%`,
                  `Capital ${formatARS(loanAmount)} · Cuota ${formatARS(installment)} · Total ${formatARS(totalRepay)}`,
                  installment,
                  spec.statuses[0]
                )
              }
              className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
            >
              Guardar Crédito
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Monto Solicitado ARS$</label>
              <input
                type="number"
                min={0}
                step={50000}
                value={loanAmount}
                onChange={(e) => setLoanAmount(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">TNA (%)</label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={loanTna}
                onChange={(e) => setLoanTna(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Cantidad de Cuotas</label>
              <input
                type="number"
                min={1}
                step={1}
                value={loanInstallments}
                onChange={(e) => setLoanInstallments(Math.max(1, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
          </div>
        </section>
      );
    }

    if (moduleId === 'costos_punto_equilibrio') {
      const unitMargin = bePrice - beVarCost;
      const breakEvenUnits = unitMargin > 0 ? Math.ceil(beFixed / unitMargin) : 0;
      const breakEvenRevenue = breakEvenUnits * bePrice;
      return (
        <section className={`rounded-2xl border p-4 space-y-3 ${panelCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-semibold">
                Punto de Equilibrio: {breakEvenUnits} cuotas/socios · Facturación: {formatARS(breakEvenRevenue)}
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                quickSaveFromCalculator(
                  `Break-Even · ${breakEvenUnits} cuotas`,
                  `Fijos ${formatARS(beFixed)} · Cuota ${formatARS(bePrice)} · Variable ${formatARS(beVarCost)} · Margen ${formatARS(unitMargin)}`,
                  breakEvenUnits,
                  spec.statuses[1]
                )
              }
              className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
            >
              Guardar Cálculo
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Costos Fijos Mensuales ARS$</label>
              <input
                type="number"
                min={0}
                step={50000}
                value={beFixed}
                onChange={(e) => setBeFixed(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Valor Cuota Promedio ARS$</label>
              <input
                type="number"
                min={0}
                step={1000}
                value={bePrice}
                onChange={(e) => setBePrice(Math.max(0, Number(e.target.value)))}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono tabular-nums ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Costo Variable Unitario ARS$</label>
              <input
                type="number"
                min={0}
                step={1000}
                value={beVarCost}
                onChange={(e) => setBeVarCost(Math.max(0, Number(e.target.value)))}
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
