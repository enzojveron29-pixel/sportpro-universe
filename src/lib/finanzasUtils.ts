export type TxDirection = 'Ingreso' | 'Egreso';
export type PaymentMethodAR = 'Efectivo' | 'Transferencia' | 'MercadoPago QR' | 'Tarjeta';

export interface FinanceLedgerEntry {
  id: string;
  dateISO: string;
  type: TxDirection;
  category: string;
  concept: string;
  paymentMethod: PaymentMethodAR;
  amount: number;
  status: 'Cobrado' | 'Pagado' | 'Pendiente';
  receiptCode: string;
}

export interface DebtorMemberRecord {
  id: string;
  member: string;
  dni: string;
  plan: string;
  daysLate: number;
  amount: number;
  status: 'Mora' | 'Cobrado';
}

export interface CashShiftCloseRecord {
  id: string;
  dateISO: string;
  shiftName: string;
  openingAmount: number;
  cashSales: number;
  digitalSales: number;
  countedCash: number;
  difference: number;
  closedBy: string;
}

export interface ActivityBudgetRecord {
  id: string;
  area: string;
  period: string;
  assigned: number;
  spent: number;
  owner: string;
}

export interface PosCatalogProduct {
  id: string;
  code: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  scope: 'cantina' | 'tienda';
}

export interface PosSaleRecord {
  id: string;
  ticketCode: string;
  timestamp: string;
  scope: 'cantina' | 'tienda';
  summary: string;
  paymentMethod: PaymentMethodAR;
  eventLabel?: string;
  total: number;
}

export interface SupplierRecord {
  id: string;
  name: string;
  cuit: string;
  category: string;
  contact: string;
  status: 'Activo' | 'Suspendido';
}

export type PurchaseOrderStatus = 'Solicitada' | 'Aprobada' | 'Recibida' | 'Pagada';

export interface PurchaseOrderRecord {
  id: string;
  code: string;
  supplierName: string;
  concept: string;
  costCenter: string;
  dateISO: string;
  amount: number;
  status: PurchaseOrderStatus;
}

export interface SponsorContractRecord {
  id: string;
  brand: string;
  tier: string;
  monthlyValue: number;
  totalContractValue: number;
  validUntilISO: string;
  deliverables: { label: string; done: boolean }[];
  status: 'Vigente' | 'Por Renovar' | 'Finalizado';
}

export interface ScholarshipRecord {
  id: string;
  beneficiary: string;
  reason: string;
  discountType: 'Porcentaje %' | 'Monto Fijo ARS$';
  value: number;
  baseFee: number;
  validUntilISO: string;
  status: 'Activa' | 'Suspendida';
}

export interface AssemblyMinuteRecord {
  id: string;
  code: string;
  dateISO: string;
  topic: string;
  quorum: string;
  votesFor: number;
  votesAgainst: number;
  abstentions: number;
  status: 'Aprobada' | 'Rechazada' | 'En Cuarto Intermedio';
  summary: string;
}

export interface CompliancePolicyRecord {
  id: string;
  policyNumber: string;
  title: string;
  provider: string;
  scope: string;
  expiryISO: string;
  status: 'Vigente' | 'Por Vencer' | 'Vencido';
}

export interface AdminExpedienteRecord {
  id: string;
  code: string;
  dateISO: string;
  subject: string;
  originArea: string;
  assignedArea: string;
  priority: 'Normal' | 'Urgente' | 'Crítico';
  status: 'Ingresado' | 'En Revisión' | 'Resuelto';
}

export interface SuiteExtraRecord {
  id: string;
  pillar: 'Convenios y Alianzas' | 'Voluntarios y Subcomisiones' | 'Flota y Transporte' | 'Obras y Mantenimiento';
  title: string;
  detail: string;
  metric: string;
  status: 'Activo' | 'En Curso' | 'Completado';
}

export interface FinanzasStoreState {
  ledger: FinanceLedgerEntry[];
  debtors: DebtorMemberRecord[];
  cashOpening: number;
  cashShiftCloses: CashShiftCloseRecord[];
  budgets: ActivityBudgetRecord[];
  posProducts: PosCatalogProduct[];
  posSales: PosSaleRecord[];
  suppliers: SupplierRecord[];
  purchaseOrders: PurchaseOrderRecord[];
  sponsors: SponsorContractRecord[];
  scholarships: ScholarshipRecord[];
  assemblies: AssemblyMinuteRecord[];
  policies: CompliancePolicyRecord[];
  expedientes: AdminExpedienteRecord[];
  suiteExtras: SuiteExtraRecord[];
}

export function formatCurrencyARS(amount: number, currency = 'ARS$'): string {
  return `${currency} ${Math.round(amount).toLocaleString('es-AR')}`;
}

export function exportFinanzasCSV(
  filenamePrefix: string,
  headers: string[],
  rows: (string | number | boolean)[][]
): void {
  const escape = (val: string | number | boolean) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filenamePrefix}_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildEmptyFinanzasStore(): FinanzasStoreState {
  return {
    ledger: [],
    debtors: [],
    cashOpening: 0,
    cashShiftCloses: [],
    budgets: [],
    posProducts: [],
    posSales: [],
    suppliers: [],
    purchaseOrders: [],
    sponsors: [],
    scholarships: [],
    assemblies: [],
    policies: [],
    expedientes: [],
    suiteExtras: [],
  };
}

export function buildSeedFinanzasStore(_institutionId: string): FinanzasStoreState {
  const today = new Date().toISOString().slice(0, 10);
  const offsetDays = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  };

  return {
    ledger: [
      { id: 'tx_1', dateISO: today, type: 'Ingreso', category: 'Cuotas Sociales', concept: 'Lote Cuotas Mensuales Plantel', paymentMethod: 'Transferencia', amount: 485000, status: 'Cobrado', receiptCode: 'REC-1041' },
      { id: 'tx_2', dateISO: today, type: 'Ingreso', category: 'Sponsors', concept: 'Cuota Mensual Banco Austral', paymentMethod: 'Transferencia', amount: 650000, status: 'Cobrado', receiptCode: 'REC-1042' },
      { id: 'tx_3', dateISO: offsetDays(-1), type: 'Egreso', category: 'Mantenimiento', concept: 'Fertilizante y corte césped cancha 1', paymentMethod: 'Efectivo', amount: 148000, status: 'Pagado', receiptCode: 'OP-408' },
      { id: 'tx_4', dateISO: offsetDays(-2), type: 'Ingreso', category: 'Bufet POS', concept: 'Recaudación jornada sábados', paymentMethod: 'MercadoPago QR', amount: 214500, status: 'Cobrado', receiptCode: 'REC-1039' },
      { id: 'tx_5', dateISO: offsetDays(-3), type: 'Egreso', category: 'Indumentaria', concept: 'Reposición medias y camisetas juego', paymentMethod: 'Transferencia', amount: 310000, status: 'Pagado', receiptCode: 'OP-405' },
    ],
    debtors: [
      { id: 'mor_1', member: 'Tomás Herrera', dni: '42881203', plan: 'Cuota Juveniles Sub-20', daysLate: 8, amount: 28500, status: 'Mora' },
      { id: 'mor_2', member: 'Camila Pereyra', dni: '44901233', plan: 'Pase Libre Smart Gym', daysLate: 5, amount: 34000, status: 'Mora' },
      { id: 'mor_3', member: 'Lautaro Páez', dni: '41772019', plan: 'Cuota Social + Seguro', daysLate: 12, amount: 22000, status: 'Mora' },
    ],
    cashOpening: 85000,
    cashShiftCloses: [
      {
        id: 'arq_1',
        dateISO: offsetDays(-1),
        shiftName: 'Turno Tarde (14:00 - 21:00)',
        openingAmount: 85000,
        cashSales: 142500,
        digitalSales: 160500,
        countedCash: 227500,
        difference: 0,
        closedBy: 'Lucía Fernández',
      },
    ],
    budgets: [
      { id: 'bud_1', area: 'Primera División & Cuerpo Técnico', period: 'Q4 2026', assigned: 1850000, spent: 1420000, owner: 'Gerencia Deportiva' },
      { id: 'bud_2', area: 'Inferiores & Cantera', period: 'Q4 2026', assigned: 980000, spent: 760000, owner: 'Coord. Juveniles' },
      { id: 'bud_3', area: 'Smart Gym & Mantenimiento', period: 'Q4 2026', assigned: 640000, spent: 675000, owner: 'Operaciones Sede' },
      { id: 'bud_4', area: 'Salud, Kinesiología & Nutrición', period: 'Q4 2026', assigned: 520000, spent: 390000, owner: 'Depto. Médico' },
    ],
    posProducts: [
      { id: 'cant1', code: 'BUF-01', name: 'Hidratación Isotónica 500ml', category: 'Bebidas', price: 2400, stock: 42, scope: 'cantina' },
      { id: 'cant2', code: 'BUF-02', name: 'Barra Proteica Recovery', category: 'Nutrición', price: 3200, stock: 28, scope: 'cantina' },
      { id: 'cant3', code: 'BUF-03', name: 'Batido Proteína Whey Post-Entreno', category: 'Nutrición', price: 5400, stock: 18, scope: 'cantina' },
      { id: 'cant4', code: 'BUF-04', name: 'Café Espresso + Tostado Integral', category: 'Cafetería', price: 4800, stock: 25, scope: 'cantina' },
      { id: 'cant5', code: 'BUF-05', name: 'Agua Mineral 1L', category: 'Bebidas', price: 1600, stock: 60, scope: 'cantina' },
      { id: 'cant6', code: 'BUF-06', name: 'Vianda Atleta Pollo & Arroz', category: 'Comidas', price: 7900, stock: 12, scope: 'cantina' },
      { id: 'tnd1', code: 'TND-01', name: 'Camiseta Oficial Titular 2026', category: 'Indumentaria', price: 48500, stock: 16, scope: 'tienda' },
      { id: 'tnd2', code: 'TND-02', name: 'Kit Entrenamiento Remera + Short', category: 'Indumentaria', price: 36900, stock: 22, scope: 'tienda' },
      { id: 'tnd3', code: 'TND-03', name: 'Buzo Térmico Staff / Plantel', category: 'Indumentaria', price: 54000, stock: 9, scope: 'tienda' },
      { id: 'tnd4', code: 'TCK-01', name: 'Entrada Platea Preferencial', category: 'Ticketing', price: 9500, stock: 85, scope: 'tienda' },
      { id: 'tnd5', code: 'TCK-02', name: 'Entrada Popular Local', category: 'Ticketing', price: 5500, stock: 140, scope: 'tienda' },
      { id: 'tnd6', code: 'TCK-03', name: 'Acceso Palco VIP + Estacionamiento', category: 'Ticketing', price: 22000, stock: 12, scope: 'tienda' },
    ],
    posSales: [
      { id: 'sale_1', ticketCode: 'POS-8801', timestamp: '11:30', scope: 'cantina', summary: '2x Hidratación Isotónica, 1x Vianda Atleta', paymentMethod: 'MercadoPago QR', total: 12700 },
      { id: 'sale_2', ticketCode: 'TCK-4402', timestamp: '10:45', scope: 'tienda', summary: '2x Entrada Platea Preferencial', paymentMethod: 'Transferencia', eventLabel: 'Fecha 14 vs Club Austral', total: 19000 },
    ],
    suppliers: [
      { id: 'sup_1', name: 'Deportes Sur S.A.', cuit: '30-71442810-9', category: 'Indumentaria y Pelotas', contact: 'ventas@deportessur.com', status: 'Activo' },
      { id: 'sup_2', name: 'NutriPro Suplementos', cuit: '30-71892231-4', category: 'Nutrición y Cantina', contact: 'pedidos@nutripro.ar', status: 'Activo' },
      { id: 'sup_3', name: 'BioTech Gym Service', cuit: '30-70981120-2', category: 'Mantenimiento Máquinas', contact: 'soporte@biotechgym.ar', status: 'Activo' },
    ],
    purchaseOrders: [
      { id: 'po_1', code: 'OC-2026-091', supplierName: 'Deportes Sur S.A.', concept: '20 Balones Match N°5 + Conos', costCenter: 'Fútbol Formativo', dateISO: today, amount: 380000, status: 'Aprobada' },
      { id: 'po_2', code: 'OC-2026-092', supplierName: 'BioTech Gym Service', concept: 'Calibración encoder y cables rack', costCenter: 'Smart Gym', dateISO: offsetDays(-2), amount: 145000, status: 'Recibida' },
    ],
    sponsors: [
      {
        id: 'spn_1',
        brand: 'Banco Austral',
        tier: 'Sponsor Principal Camiseta',
        monthlyValue: 650000,
        totalContractValue: 7800000,
        validUntilISO: offsetDays(180),
        deliverables: [
          { label: 'Logo frente camiseta titular', done: true },
          { label: 'Cartelería LED Cancha 1', done: true },
          { label: 'Activación Fan Day trimestral', done: false },
        ],
        status: 'Vigente',
      },
      {
        id: 'spn_2',
        brand: 'HidraMax Isotónica',
        tier: 'Sponsor Nutrición & Smart Gym',
        monthlyValue: 280000,
        totalContractValue: 3360000,
        validUntilISO: offsetDays(25),
        deliverables: [
          { label: 'Heladeras ploteadas en Smart Gym', done: true },
          { label: 'Mención redes post-partido', done: true },
        ],
        status: 'Por Renovar',
      },
    ],
    scholarships: [
      { id: 'bec_1', beneficiary: 'Hermanos Valenzuela (Mateo y Sofía)', reason: 'Grupo Familiar (Hermanos)', discountType: 'Porcentaje %', value: 35, baseFee: 45000, validUntilISO: offsetDays(120), status: 'Activa' },
      { id: 'bec_2', beneficiary: 'Tomás Etcheverry (Sub-18)', reason: 'Beca Mérito Deportivo', discountType: 'Porcentaje %', value: 50, baseFee: 32000, validUntilISO: offsetDays(90), status: 'Activa' },
      { id: 'bec_3', beneficiary: 'Julián Acosta', reason: 'Beca Social Institucional', discountType: 'Monto Fijo ARS$', value: 15000, baseFee: 30000, validUntilISO: offsetDays(60), status: 'Activa' },
    ],
    assemblies: [
      {
        id: 'asm_1',
        code: 'ACTA-CD-118',
        dateISO: offsetDays(-7),
        topic: 'Aprobación Balance Trimestral y Obra Vestuarios Norte',
        quorum: '14/18 miembros',
        votesFor: 13,
        votesAgainst: 1,
        abstentions: 0,
        status: 'Aprobada',
        summary: 'Se aprueba presupuesto de remodelación de vestuarios con fondo de reservas institucionales.',
      },
    ],
    policies: [
      { id: 'pol_1', policyNumber: 'POL-ART-99812', title: 'Cobertura ART Plantel & Staff Técnico', provider: 'Prevención ART', scope: 'Personal y Jugadores Profesionales', expiryISO: offsetDays(110), status: 'Vigente' },
      { id: 'pol_2', policyNumber: 'POL-RC-44210', title: 'Seguro Responsabilidad Civil Espectadores', provider: 'La Caja Seguros', scope: 'Estadio y Sede Central', expiryISO: offsetDays(12), status: 'Por Vencer' },
      { id: 'pol_3', policyNumber: 'HAB-MUN-2026', title: 'Habilitación Municipal Natatorio y Gimnasio', provider: 'Municipio Local', scope: 'Anexo Acuático & Smart Gym', expiryISO: offsetDays(210), status: 'Vigente' },
    ],
    expedientes: [
      { id: 'exp_1', code: 'EXP-412', dateISO: today, subject: 'Solicitud autorización viaje torneo regional Sub-16', originArea: 'Coordinación Juveniles', assignedArea: 'Comisión Directiva', priority: 'Urgente', status: 'En Revisión' },
      { id: 'exp_2', code: 'EXP-409', dateISO: offsetDays(-3), subject: 'Renovación convenio médico diagnóstico por imágenes', originArea: 'Depto. Médico', assignedArea: 'Tesorería', priority: 'Normal', status: 'Resuelto' },
    ],
    suiteExtras: [
      { id: 'ext_1', pillar: 'Convenios y Alianzas', title: 'Convenio Colegio San Martín (Uso Piletas)', detail: '3 turnos semanales educación física', metric: 'ARS$ 420.000/mes', status: 'Activo' },
      { id: 'ext_2', pillar: 'Voluntarios y Subcomisiones', title: 'Subcomisión Padres Fútbol Formativo', detail: '18 voluntarios acreditados para torneos', metric: '18 activos', status: 'Activo' },
      { id: 'ext_3', pillar: 'Flota y Transporte', title: 'Micro Institucional Sprinter 24 asientos', detail: 'VTV vigente · Seguro flota al día', metric: '42.300 km', status: 'Activo' },
      { id: 'ext_4', pillar: 'Obras y Mantenimiento', title: 'Luminarias LED Cancha Auxiliar 2', detail: 'Avance de obra civil y cableado 75%', metric: '75% avance', status: 'En Curso' },
    ],
  };
}
