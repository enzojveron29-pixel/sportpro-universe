import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Activity,
  ArrowUpRight,
  Bot,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  FolderSearch,
  GitBranch,
  Inbox,
  Kanban,
  List,
  Plus,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Target,
  Trash2,
  Users,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import { getAuthBearerToken } from '../../../lib/firebase';
import {
  answerInstitutionalQueryLocal,
  buildExpediente360,
  computeRiskLevel,
  exportInstitutionalExcel,
  exportInstitutionalTableCSV,
  exportInstitutionalTablePDF,
} from '../../../lib/institutionalAdminPure';
import type {
  AdvancedToolKey,
  InstitutionalAIResponse,
  InstitutionalRiskRecord,
  OrgTreeNode,
  ResponsibilityTaskRecord,
} from '../../../types/institutionalAdmin';
import { StrategicIntelligenceModule } from '../StrategicIntelligenceModule';
import { AdminSharedProps, getSemaforoColor } from './adminViewProps';

const AI_PRESETS = [
  '¿Cuál es la situación financiera, saldo, egresos y morosidad actual?',
  '¿Qué documentos, pólizas o habilitaciones están vencidos o próximos a vencer?',
  'Dame el diagnóstico completo del Semáforo Institucional y los riesgos críticos.',
  'Genera un informe ejecutivo listo para Comisión Directiva con recomendaciones.',
];

const RISK_CATEGORIES: InstitutionalRiskRecord['category'][] = [
  'Administrativo',
  'Financiero',
  'Operativo',
  'Infraestructura',
  'Legal / Cumplimiento',
  'Reputacional',
];

const TASK_STATUSES: ResponsibilityTaskRecord['status'][] = [
  'Pendiente',
  'En Curso',
  'En Revisión',
  'Completada',
];

export const AdminAdvancedSuiteViews: React.FC<
  AdminSharedProps & { toolKey: AdvancedToolKey }
> = ({
  toolKey,
  isDark,
  selectedSede,
  bundle,
  identity,
  saveRecord,
  removeRecord,
  finanzas,
  updateFinanzas,
  hr,
  updateHR,
  instalaciones,
  registry,
  categoryRegistry,
  semaforo,
  decisions,
  digitalTwin,
  orgTree,
  averageAttendancePct,
  onSelectModule,
  cardCls,
  subCardCls,
  inputCls,
  btnPrimaryCls,
  btnSecondaryCls,
  textPrimary,
  textMuted,
}) => {
  const { activeInstitution, moduleItems, auditLogs, logAudit, addNotification, navigateTo } =
    useSportPro();

  // A. Digital Twin selected branch
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');

  // B. OrgTree expanded nodes
  const [collapsedNodes, setCollapsedNodes] = useState<Record<string, boolean>>({});

  // C. Decision Center filter
  const [decisionFilter, setDecisionFilter] = useState<string>('Todos');

  // D. Expediente 360 search & selection
  const [expSearch, setExpSearch] = useState('');
  const [selectedPersonId, setSelectedPersonId] = useState<string>(
    () => registry.persons[0]?.id || ''
  );

  // G. Risk Matrix state
  const [selectedMatrixCell, setSelectedMatrixCell] = useState<{
    p: number;
    i: number;
  } | null>(null);
  const [riskForm, setRiskForm] = useState({
    title: '',
    category: 'Operativo' as InstitutionalRiskRecord['category'],
    probability: 3 as 1 | 2 | 3 | 4 | 5,
    impact: 3 as 1 | 2 | 3 | 4 | 5,
    ownerName: 'Dirección General',
    mitigationPlan: '',
    reviewDateISO: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  });

  // H. Responsibility board state
  const [taskView, setTaskView] = useState<'kanban' | 'tabla'>('kanban');
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    areaLabel: 'Administración',
    assigneeName: '',
    assigneeRole: 'Responsable de Área',
    dueDateISO: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    priority: 'Media' as ResponsibilityTaskRecord['priority'],
  });

  // I. AI Assistant state
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<InstitutionalAIResponse | null>(null);
  const [copiedMd, setCopiedMd] = useState(false);

  // ============================================================================
  // A. GEMELO DIGITAL INSTITUCIONAL
  // ============================================================================
  const activeTwinNode = useMemo(() => {
    if (!digitalTwin.length) return null;
    return (
      digitalTwin.find((n) => n.branchId === selectedBranchId) ||
      digitalTwin.find(
        (n) =>
          selectedSede !== 'Todas las Sedes' &&
          n.branchName.toLowerCase() === selectedSede.toLowerCase()
      ) ||
      digitalTwin[0]
    );
  }, [digitalTwin, selectedBranchId, selectedSede]);

  // ============================================================================
  // D. EXPEDIENTE DIGITAL ÚNICO 360°
  // ============================================================================
  const filteredPersonsExp = useMemo(() => {
    const q = expSearch.trim().toLowerCase();
    return registry.persons
      .filter((p) => {
        if (!q) return true;
        const dossier = registry.dossiers[p.id];
        return (
          p.fullName.toLowerCase().includes(q) ||
          p.legajoCode.toLowerCase().includes(q) ||
          (dossier?.dni || '').toLowerCase().includes(q) ||
          p.primaryDiscipline.toLowerCase().includes(q)
        );
      })
      .slice(0, 40);
  }, [registry.persons, registry.dossiers, expSearch]);

  const activePerson360 = useMemo(() => {
    const found =
      registry.persons.find((p) => p.id === selectedPersonId) ||
      filteredPersonsExp[0] ||
      null;
    if (!found) return null;
    return buildExpediente360({
      person: found,
      dossier: registry.dossiers[found.id],
      finanzas,
      bundle,
      moduleItems,
      auditLogs,
    });
  }, [
    registry.persons,
    registry.dossiers,
    selectedPersonId,
    filteredPersonsExp,
    finanzas,
    bundle,
    moduleItems,
    auditLogs,
  ]);

  // ============================================================================
  // B. ORGANIGRAMA RENDERER
  // ============================================================================
  const toggleOrgNode = (id: string) => {
    setCollapsedNodes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderOrgBranch = (node: OrgTreeNode, depth = 0): React.ReactNode => {
    const isCollapsed = Boolean(collapsedNodes[node.id]);
    const hasChildren = node.children.length > 0;
    return (
      <div key={node.id} className={depth > 0 ? 'ml-5 pl-4 border-l border-slate-300 dark:border-white/10' : ''}>
        <div
          className={`p-3 rounded-xl border mb-2 flex flex-wrap items-center justify-between gap-2 ${subCardCls}`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {hasChildren ? (
              <button
                type="button"
                onClick={() => toggleOrgNode(node.id)}
                className={`p-1 rounded-lg ${btnSecondaryCls} cursor-pointer`}
                aria-label="Expandir o colapsar nodo"
              >
                {isCollapsed ? (
                  <ChevronRight className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            ) : (
              <span className="w-6 h-6 rounded-lg bg-[#3B7DDD]/15 text-[#3B7DDD] flex items-center justify-center text-[11px] font-bold shrink-0">
                {node.name.slice(0, 2).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-sm font-semibold ${textPrimary}`}>{node.name}</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#C83246]/15 text-[#C83246]">
                  {node.roleTitle}
                </span>
              </div>
              <p className={`text-xs ${textMuted}`}>
                {node.governingBody} · {node.sedeName}
                {node.email ? ` · ${node.email}` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-500 font-semibold">
              {node.status}
            </span>
            {hasChildren && (
              <span className={`text-xs font-mono tabular-nums ${textMuted}`}>
                {node.children.length} subnodo(s)
              </span>
            )}
          </div>
        </div>
        {hasChildren && !isCollapsed && (
          <div className="space-y-1">{node.children.map((c) => renderOrgBranch(c, depth + 1))}</div>
        )}
      </div>
    );
  };

  // ============================================================================
  // C. CENTRO DE DECISIONES QUICK ACTIONS
  // ============================================================================
  const handleQuickDecisionApprove = async (item: (typeof decisions)[number]) => {
    const nowISO = new Date().toISOString();
    if (item.source === 'compras') {
      updateFinanzas((prev) => ({
        ...prev,
        purchaseOrders: prev.purchaseOrders.map((po) =>
          po.id === item.rawId ? { ...po, status: 'Aprobada' } : po
        ),
      }));
      logAudit('Aprobar Orden de Compra', 'administracion_institucional', item.title);
      addNotification({
        title: 'Orden de Compra Aprobada',
        body: item.title,
        level: 'info',
        moduleId: 'administracion_institucional',
      });
      return;
    }

    if (item.source === 'rrhh') {
      updateHR((prev) => ({
        ...prev,
        leaves: prev.leaves.map((lv) =>
          lv.id === item.rawId ? { ...lv, status: 'Aprobada' } : lv
        ),
      }));
      logAudit('Aprobar Licencia RRHH', 'administracion_institucional', item.title);
      addNotification({
        title: 'Licencia Aprobada',
        body: item.title,
        level: 'info',
        moduleId: 'administracion_institucional',
      });
      return;
    }

    if (item.source === 'gobierno') {
      const targetVote = bundle.votes.find((v) => v.id === item.rawId);
      if (!targetVote) return;
      const updated = {
        ...targetVote,
        votesFor: targetVote.votesFor + 1,
        status: 'Aprobada' as const,
        updatedAtISO: nowISO,
      };
      await saveRecord('governance_vote', updated.title, updated.status, updated, (prev) => ({
        ...prev,
        votes: prev.votes.map((v) => (v.id === updated.id ? updated : v)),
      }));
      logAudit('Aprobar Resolución Directiva', 'administracion_institucional', updated.title);
      return;
    }

    if (item.source === 'atencion') {
      const targetSrv = bundle.memberServices.find((s) => s.id === item.rawId);
      if (!targetSrv) return;
      const updated = {
        ...targetSrv,
        status: 'En Gestión' as const,
        updatedAtISO: nowISO,
      };
      await saveRecord('member_service', updated.subject, updated.status, updated, (prev) => ({
        ...prev,
        memberServices: prev.memberServices.map((s) => (s.id === updated.id ? updated : s)),
      }));
      logAudit('Tomar Caso Atención al Socio', 'administracion_institucional', updated.subject);
    }
  };

  // ============================================================================
  // G. RISK MATRIX HANDLERS
  // ============================================================================
  const handleAddRisk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!riskForm.title.trim()) return;
    const { score, level } = computeRiskLevel(riskForm.probability, riskForm.impact);
    const rec: InstitutionalRiskRecord = {
      id: `rsk_${Date.now()}`,
      institutionId: activeInstitution.id,
      code: `RSK-${String(bundle.risks.length + 1).padStart(3, '0')}`,
      title: riskForm.title.trim(),
      category: riskForm.category,
      probability: riskForm.probability,
      impact: riskForm.impact,
      score,
      level,
      ownerName: riskForm.ownerName.trim() || 'Dirección',
      mitigationPlan: riskForm.mitigationPlan.trim() || 'Monitoreo y revisión mensual.',
      reviewDateISO: riskForm.reviewDateISO,
      status: 'Identificado',
      updatedAtISO: new Date().toISOString(),
    };
    await saveRecord('risk_item', `${rec.code} ${rec.title}`, rec.status, rec, (prev) => ({
      ...prev,
      risks: [rec, ...prev.risks],
    }));
    logAudit('Alta de Riesgo Institucional', 'administracion_institucional', `${rec.code} (${rec.level})`);
    setRiskForm({
      ...riskForm,
      title: '',
      mitigationPlan: '',
    });
  };

  const handleRiskStatusChange = async (
    risk: InstitutionalRiskRecord,
    status: InstitutionalRiskRecord['status']
  ) => {
    const updated: InstitutionalRiskRecord = {
      ...risk,
      status,
      updatedAtISO: new Date().toISOString(),
    };
    await saveRecord('risk_item', `${updated.code} ${updated.title}`, status, updated, (prev) => ({
      ...prev,
      risks: prev.risks.map((r) => (r.id === updated.id ? updated : r)),
    }));
    logAudit('Actualizar Estado de Riesgo', 'administracion_institucional', `${updated.code} -> ${status}`);
  };

  // ============================================================================
  // H. RESPONSIBILITY TASK HANDLERS
  // ============================================================================
  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    const rec: ResponsibilityTaskRecord = {
      id: `tsk_${Date.now()}`,
      institutionId: activeInstitution.id,
      title: taskForm.title.trim(),
      description: taskForm.description.trim() || 'Seguimiento administrativo asignado.',
      areaLabel: taskForm.areaLabel,
      assigneeName: taskForm.assigneeName.trim() || 'Sin asignar',
      assigneeRole: taskForm.assigneeRole.trim() || 'Staff',
      dueDateISO: taskForm.dueDateISO,
      priority: taskForm.priority,
      progressPct: 0,
      sourceModule: 'Tablero Ejecutivo',
      status: 'Pendiente',
      updatedAtISO: new Date().toISOString(),
    };
    await saveRecord('responsibility_task', rec.title, rec.status, rec, (prev) => ({
      ...prev,
      tasks: [rec, ...prev.tasks],
    }));
    logAudit('Crear Responsabilidad', 'administracion_institucional', `${rec.title} (${rec.assigneeName})`);
    setTaskForm({ ...taskForm, title: '', description: '' });
  };

  const handleTaskStatusUpdate = async (
    task: ResponsibilityTaskRecord,
    status: ResponsibilityTaskRecord['status']
  ) => {
    const progressPct =
      status === 'Completada'
        ? 100
        : status === 'En Revisión'
        ? 80
        : status === 'En Curso'
        ? Math.max(35, task.progressPct)
        : 0;
    const updated: ResponsibilityTaskRecord = {
      ...task,
      status,
      progressPct,
      updatedAtISO: new Date().toISOString(),
    };
    await saveRecord('responsibility_task', updated.title, status, updated, (prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === updated.id ? updated : t)),
    }));
    logAudit('Actualizar Tarea Institucional', 'administracion_institucional', `${updated.title} -> ${status}`);
  };

  // ============================================================================
  // I. AI ASSISTANT QUERY HANDLER (SERVER GEMINI + LOCAL GROUNDED FALLBACK)
  // ============================================================================
  const handleRunAIQuery = async (customPrompt?: string) => {
    const promptText = (customPrompt ?? aiPrompt).trim();
    if (!promptText) return;
    if (customPrompt) setAiPrompt(customPrompt);
    setAiLoading(true);
    setCopiedMd(false);

    const localFallback = () =>
      answerInstitutionalQueryLocal({
        prompt: promptText,
        institutionName: identity.commercialName || activeInstitution.name,
        currency: activeInstitution.currency || 'ARS$',
        bundle,
        finanzas,
        hr,
        instalaciones,
        persons: registry.persons,
        disciplines: categoryRegistry.disciplines,
        categories: categoryRegistry.categories,
        semaforo,
        decisions,
      });

    try {
      const token = await getAuthBearerToken();
      const snapshot = {
        institution: {
          name: identity.commercialName || activeInstitution.name,
          legalName: identity.legalName,
          taxId: identity.taxId,
          currency: activeInstitution.currency || 'ARS$',
          sedes: activeInstitution.branches?.map((b) => b.name) || ['Sede Central'],
        },
        counts: {
          persons: registry.persons.length,
          staff: hr.staff.length,
          disciplines: categoryRegistry.disciplines.length,
          categories: categoryRegistry.categories.length,
          spaces: instalaciones.spaces.length,
          documents: bundle.documents.length,
          regulations: bundle.regulations.length,
          agreements: bundle.agreements.length,
          risks: bundle.risks.length,
          openTasks: bundle.tasks.filter((t) => t.status !== 'Completada').length,
          pendingDecisions: decisions.length,
        },
        finance: {
          ingresos: finanzas.ledger.filter((t) => t.type === 'Ingreso').reduce((a, b) => a + b.amount, 0),
          egresos: finanzas.ledger.filter((t) => t.type === 'Egreso').reduce((a, b) => a + b.amount, 0),
          debtorsInMoraCount: finanzas.debtors.filter((d) => d.status === 'Mora').length,
          debtorsInMoraARS: finanzas.debtors
            .filter((d) => d.status === 'Mora')
            .reduce((a, b) => a + b.amount, 0),
          pendingPurchaseOrders: finanzas.purchaseOrders.filter((p) => p.status === 'Solicitada').length,
          accountsCount: bundle.financeAccounts.length,
        },
        averageAttendancePct,
        semaforo: semaforo.map((s) => ({
          label: s.label,
          status: s.status,
          scorePct: s.scorePct,
          summary: s.summary,
        })),
        decisionsTop: decisions.slice(0, 12).map((d) => ({
          category: d.categoryLabel,
          title: d.title,
          priority: d.priority,
        })),
        risksTop: bundle.risks.slice(0, 12).map((r) => ({
          code: r.code,
          title: r.title,
          level: r.level,
          status: r.status,
        })),
        expiringDocuments: bundle.documents
          .filter((d) => d.status === 'Vencido' || d.status === 'Por Vencer')
          .slice(0, 12)
          .map((d) => ({
            title: d.title,
            docType: d.docType,
            expiresAtISO: d.expiresAtISO,
            status: d.status,
          })),
      };

      const resp = await fetch('/api/institutional-admin/ai-query', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          prompt: promptText,
          institutionName: identity.commercialName || activeInstitution.name,
          snapshot,
        }),
      });

      if (!resp.ok) {
        setAiResult(localFallback());
      } else {
        const data = (await resp.json()) as InstitutionalAIResponse;
        if (data && data.answer) {
          setAiResult(data);
        } else {
          setAiResult(localFallback());
        }
      }
      logAudit('Consulta Asistente Administrativo IA', 'administracion_institucional', promptText.slice(0, 120));
    } catch {
      setAiResult(localFallback());
    } finally {
      setAiLoading(false);
    }
  };

  // ============================================================================
  // RENDER BY TOOL KEY
  // ============================================================================
  if (toolKey === 'gemelo_digital') {
    const branchSpaces = activeTwinNode
      ? instalaciones.spaces.filter(
          (sp) =>
            sp.venue.toLowerCase().includes(activeTwinNode.branchName.toLowerCase()) ||
            digitalTwin.length === 1
        )
      : instalaciones.spaces;

    return (
      <div className="space-y-4">
        <div className={`p-5 ${cardCls} flex flex-wrap items-center justify-between gap-3`}>
          <div>
            <h2 className={`text-lg font-bold ${textPrimary}`}>
              A. Gemelo Digital Institucional
            </h2>
            <p className={`text-xs ${textMuted}`}>
              Representación operativa en tiempo real de sedes, espacios, ocupación, dotación e incidencias.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectModule('m11_instalaciones_patrimonio')}
            className={`${btnSecondaryCls} whitespace-nowrap shrink-0 flex items-center gap-1.5`}
          >
            <span>Gestionar Espacios y Daños</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {digitalTwin.map((node) => {
            const occPct =
              node.totalCapacity > 0
                ? Math.min(100, Math.round((node.currentOccupancy / node.totalCapacity) * 100))
                : 0;
            const selected = activeTwinNode?.branchId === node.branchId;
            return (
              <button
                key={node.branchId}
                type="button"
                onClick={() => setSelectedBranchId(node.branchId)}
                className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                  selected
                    ? 'border-[#C83246] bg-[#C83246]/10'
                    : subCardCls
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Building2 className="w-4 h-4 text-[#C83246] shrink-0" />
                    <span className={`text-sm font-bold truncate ${textPrimary}`}>
                      {node.branchName}
                    </span>
                  </div>
                  <span
                    className="text-[11px] font-bold px-2 py-0.5 rounded-md uppercase"
                    style={{
                      backgroundColor: `${getSemaforoColor(node.healthStatus)}22`,
                      color: getSemaforoColor(node.healthStatus),
                    }}
                  >
                    {node.healthStatus}
                  </span>
                </div>
                <p className={`text-xs truncate mb-3 ${textMuted}`}>{node.address}</p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className={`p-2 rounded-lg ${isDark ? 'bg-black/30' : 'bg-white'}`}>
                    <div className={`text-sm font-bold tabular-nums ${textPrimary}`}>
                      {node.spacesCount}
                    </div>
                    <div className={`text-[10px] ${textMuted}`}>Espacios</div>
                  </div>
                  <div className={`p-2 rounded-lg ${isDark ? 'bg-black/30' : 'bg-white'}`}>
                    <div className={`text-sm font-bold tabular-nums ${textPrimary}`}>
                      {node.membersCount}
                    </div>
                    <div className={`text-[10px] ${textMuted}`}>Socios</div>
                  </div>
                  <div className={`p-2 rounded-lg ${isDark ? 'bg-black/30' : 'bg-white'}`}>
                    <div className={`text-sm font-bold tabular-nums ${textPrimary}`}>
                      {occPct}%
                    </div>
                    <div className={`text-[10px] ${textMuted}`}>Ocupación</div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {activeTwinNode && (
          <div className={`p-5 ${cardCls} space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className={`text-sm font-bold ${textPrimary}`}>
                  Detalle Operativo · {activeTwinNode.branchName}
                </h3>
                <p className={`text-xs ${textMuted}`}>
                  Staff asignado: {activeTwinNode.staffCount} · Mantenimiento pendiente:{' '}
                  {activeTwinNode.maintenanceTickets} · Reportes de daños:{' '}
                  {activeTwinNode.openDamageReports}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeTwinNode.disciplines.map((d) => (
                  <span
                    key={d}
                    className="text-[11px] px-2 py-0.5 rounded-md bg-[#3B7DDD]/15 text-[#3B7DDD] font-medium"
                  >
                    {d}
                  </span>
                ))}
              </div>
            </div>

            {branchSpaces.length === 0 ? (
              <p className={`text-xs ${textMuted}`}>
                No hay espacios registrados en esta sede aún. Puedes darlos de alta en Instalaciones y Patrimonio.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {branchSpaces.map((sp) => {
                  const pct =
                    sp.capacity > 0 ? Math.min(100, Math.round((sp.occupied / sp.capacity) * 100)) : 0;
                  return (
                    <div key={sp.id} className={`p-3 rounded-xl border ${subCardCls} space-y-2`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-bold ${textPrimary}`}>{sp.name}</span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                            sp.status === 'Operativa' || sp.status === 'Reservada'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : sp.status === 'Mantenimiento'
                              ? 'bg-amber-500/15 text-amber-500'
                              : 'bg-rose-500/15 text-rose-500'
                          }`}
                        >
                          {sp.status}
                        </span>
                      </div>
                      <p className={`text-[11px] ${textMuted}`}>
                        {sp.type} · Resp: {sp.manager}
                      </p>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={textMuted}>Ocupación</span>
                        <span className={`font-semibold tabular-nums ${textPrimary}`}>
                          {sp.occupied}/{sp.capacity} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: pct > 90 ? '#EF4444' : pct > 70 ? '#F59E0B' : '#10B981',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (toolKey === 'organigrama') {
    return (
      <div className="space-y-4">
        <div className={`p-5 ${cardCls} flex flex-wrap items-center justify-between gap-3`}>
          <div>
            <h2 className={`text-lg font-bold ${textPrimary}`}>B. Organigrama Inteligente</h2>
            <p className={`text-xs ${textMuted}`}>
              Estructura jerárquica integrada automáticamente con Autoridades Directivas, RRHH y Disciplinas.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onSelectModule('m02_autoridades')}
              className={`${btnSecondaryCls} whitespace-nowrap shrink-0 flex items-center gap-1.5`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Editar Autoridades</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectModule('m07_rrhh')}
              className={`${btnSecondaryCls} whitespace-nowrap shrink-0 flex items-center gap-1.5`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>Ver Staff RRHH</span>
            </button>
          </div>
        </div>

        <div className={`p-5 ${cardCls}`}>{renderOrgBranch(orgTree)}</div>
      </div>
    );
  }

  if (toolKey === 'centro_decisiones') {
    const filteredDecisions =
      decisionFilter === 'Todos'
        ? decisions
        : decisions.filter((d) => d.source === decisionFilter);

    return (
      <div className="space-y-4">
        <div className={`p-5 ${cardCls} flex flex-wrap items-center justify-between gap-3`}>
          <div>
            <h2 className={`text-lg font-bold ${textPrimary}`}>C. Centro de Decisiones</h2>
            <p className={`text-xs ${textMuted}`}>
              Bandeja unificada de aprobaciones ejecutivas pendientes ({decisions.length} total).
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'Todos', label: 'Todos' },
              { id: 'admisiones', label: 'Admisiones' },
              { id: 'compras', label: 'Compras' },
              { id: 'rrhh', label: 'Licencias RRHH' },
              { id: 'gobierno', label: 'Votaciones' },
              { id: 'documentacion', label: 'Vencimientos' },
              { id: 'atencion', label: 'Atención / Bajas' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setDecisionFilter(f.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  decisionFilter === f.id ? btnPrimaryCls : btnSecondaryCls
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredDecisions.length === 0 ? (
          <div className={`p-8 ${cardCls} text-center space-y-2`}>
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
            <p className={`text-sm font-semibold ${textPrimary}`}>
              No hay decisiones pendientes en esta vista
            </p>
            <p className={`text-xs ${textMuted}`}>
              Todas las aprobaciones de compras, licencias, admisiones y resoluciones están al día.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredDecisions.map((item) => (
              <div
                key={item.id}
                className={`p-4 ${cardCls} flex flex-wrap items-center justify-between gap-3`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase ${
                        item.priority === 'Crítica'
                          ? 'bg-rose-500/15 text-rose-500'
                          : item.priority === 'Alta'
                          ? 'bg-amber-500/15 text-amber-500'
                          : 'bg-sky-500/15 text-sky-500'
                      }`}
                    >
                      {item.priority}
                    </span>
                    <span className={`text-xs font-semibold ${textMuted}`}>
                      {item.categoryLabel} · {item.dateISO}
                    </span>
                  </div>
                  <h4 className={`text-sm font-bold ${textPrimary}`}>{item.title}</h4>
                  <p className={`text-xs ${textMuted}`}>{item.subtitle}</p>
                </div>

                <div className="flex items-center gap-2">
                  {item.canQuickApprove && (
                    <button
                      type="button"
                      onClick={() => void handleQuickDecisionApprove(item)}
                      className={`${btnPrimaryCls} whitespace-nowrap shrink-0 flex items-center gap-1.5`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Aprobar / Tomar</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectModule(item.targetModuleKey)}
                    className={`${btnSecondaryCls} whitespace-nowrap shrink-0 flex items-center gap-1`}
                  >
                    <span>Ir al Módulo</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (toolKey === 'expediente_360') {
    return (
      <div className="space-y-4">
        <div className={`p-5 ${cardCls} flex flex-wrap items-center justify-between gap-3`}>
          <div>
            <h2 className={`text-lg font-bold ${textPrimary}`}>D. Expediente Digital Único 360°</h2>
            <p className={`text-xs ${textMuted}`}>
              Ficha institucional unificada del socio, deportista o integrante del staff con legajo, cuotas, documentos y QR.
            </p>
          </div>
          {activePerson360 && (
            <button
              type="button"
              onClick={() =>
                exportInstitutionalTablePDF({
                  institutionName: identity.commercialName || activeInstitution.name,
                  title: `Expediente 360° · ${activePerson360.fullName}`,
                  subtitle: `Legajo ${activePerson360.legajoCode} · DNI ${activePerson360.dni || 'N/D'}`,
                  headers: ['Dimensión', 'Detalle Verificado'],
                  rows: [
                    ['Legajo / Rol', `${activePerson360.legajoCode} · ${activePerson360.roleTag}`],
                    ['Estado / Sede', `${activePerson360.status} · ${activePerson360.sedeName}`],
                    ['Disciplina / Categoría', `${activePerson360.discipline} · ${activePerson360.categoryName}`],
                    ['Apto Médico / Cuota', `${activePerson360.medicalBadge} · ${activePerson360.feeStatus}`],
                    ['Asistencia / Deuda ARS$', `${activePerson360.attendancePct}% · ARS$ ${activePerson360.financialDebtARS}`],
                    ['Documentos Vinculados', String(activePerson360.documents.length)],
                    ['Becas Activas', activePerson360.scholarships.join('; ') || 'Ninguna'],
                  ],
                  filenamePrefix: `expediente_360_${activePerson360.legajoCode}`,
                })
              }
              className={`${btnSecondaryCls} whitespace-nowrap shrink-0 flex items-center gap-1.5`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar Ficha PDF</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className={`lg:col-span-4 p-4 ${cardCls} space-y-3`}>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={expSearch}
                onChange={(e) => setExpSearch(e.target.value)}
                placeholder="Buscar por nombre, legajo, DNI..."
                className={`w-full pl-9 pr-3 py-2 rounded-lg border text-xs ${inputCls}`}
              />
            </div>
            <div className="max-h-[420px] overflow-y-auto space-y-1.5">
              {filteredPersonsExp.length === 0 ? (
                <p className={`text-xs py-4 text-center ${textMuted}`}>
                  Sin personas coincidentes en el padrón.
                </p>
              ) : (
                filteredPersonsExp.map((p) => {
                  const active = activePerson360?.personId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPersonId(p.id)}
                      className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                        active ? 'border-[#C83246] bg-[#C83246]/10' : subCardCls
                      }`}
                    >
                      <div className={`text-xs font-bold truncate ${textPrimary}`}>{p.fullName}</div>
                      <div className={`text-[11px] truncate ${textMuted}`}>
                        {p.legajoCode} · {p.profileKind} · {p.primaryDiscipline}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className={`lg:col-span-8 p-5 ${cardCls}`}>
            {!activePerson360 ? (
              <div className="py-12 text-center space-y-2">
                <FolderSearch className="w-8 h-8 text-slate-400 mx-auto" />
                <p className={`text-sm font-semibold ${textPrimary}`}>
                  No hay personas registradas todavía
                </p>
                <button
                  type="button"
                  onClick={() => onSelectModule('m05_miembros')}
                  className={btnPrimaryCls}
                >
                  Ir a Padrón de Usuarios y Miembros
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/10">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-[#C83246]/15 text-[#C83246]">
                        {activePerson360.legajoCode}
                      </span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500">
                        {activePerson360.status}
                      </span>
                      {activePerson360.isMinor && (
                        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-amber-500/15 text-amber-500">
                          Menor Protegido
                        </span>
                      )}
                    </div>
                    <h3 className={`text-lg font-bold ${textPrimary}`}>{activePerson360.fullName}</h3>
                    <p className={`text-xs ${textMuted}`}>
                      {activePerson360.roleTag} · {activePerson360.sedeName} · {activePerson360.discipline} ({activePerson360.categoryName})
                    </p>
                    <p className={`text-xs ${textMuted}`}>
                      DNI: {activePerson360.dni || 'Sin cargar'} · Email: {activePerson360.email || '—'} · Tel: {activePerson360.phone || '—'}
                    </p>
                  </div>

                  <div className="p-2 rounded-xl bg-white border border-slate-200 shrink-0">
                    <QRCodeSVG
                      value={activePerson360.smartQrCode || activePerson360.legajoCode}
                      size={76}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className={`p-3 rounded-xl border ${subCardCls}`}>
                    <div className={`text-[11px] ${textMuted}`}>Apto Médico</div>
                    <div className={`text-sm font-bold ${textPrimary}`}>{activePerson360.medicalBadge}</div>
                  </div>
                  <div className={`p-3 rounded-xl border ${subCardCls}`}>
                    <div className={`text-[11px] ${textMuted}`}>Estado Cuota</div>
                    <div className={`text-sm font-bold ${textPrimary}`}>{activePerson360.feeStatus}</div>
                  </div>
                  <div className={`p-3 rounded-xl border ${subCardCls}`}>
                    <div className={`text-[11px] ${textMuted}`}>Asistencia</div>
                    <div className={`text-sm font-bold tabular-nums ${textPrimary}`}>
                      {activePerson360.attendancePct}%
                    </div>
                  </div>
                  <div className={`p-3 rounded-xl border ${subCardCls}`}>
                    <div className={`text-[11px] ${textMuted}`}>Deuda Activa</div>
                    <div className={`text-sm font-bold tabular-nums ${activePerson360.financialDebtARS > 0 ? 'text-rose-500' : textPrimary}`}>
                      {activeInstitution.currency || 'ARS$'} {activePerson360.financialDebtARS.toLocaleString('es-AR')}
                    </div>
                  </div>
                </div>

                {(activePerson360.guardianName || activePerson360.emergencyPhone) && (
                  <div className={`p-3 rounded-xl border ${subCardCls} text-xs`}>
                    <span className={`font-semibold ${textPrimary}`}>Responsables y Emergencia: </span>
                    <span className={textMuted}>
                      Tutor: {activePerson360.guardianName || '—'} ({activePerson360.guardianPhone || '—'}) · Emergencia: {activePerson360.emergencyPhone || '—'}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className={`p-3 rounded-xl border ${subCardCls} space-y-2`}>
                    <h4 className={`text-xs font-bold ${textPrimary}`}>
                      Documentación y Legajo ({activePerson360.documents.length})
                    </h4>
                    {activePerson360.documents.length === 0 ? (
                      <p className={`text-xs ${textMuted}`}>Sin documentos adjuntos aún.</p>
                    ) : (
                      <ul className="space-y-1">
                        {activePerson360.documents.map((doc, idx) => (
                          <li key={idx} className={`text-xs flex justify-between gap-2 ${textMuted}`}>
                            <span className="truncate">{doc.title} ({doc.docType})</span>
                            <span className="font-semibold shrink-0">{doc.status}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className={`p-3 rounded-xl border ${subCardCls} space-y-2`}>
                    <h4 className={`text-xs font-bold ${textPrimary}`}>
                      Trazabilidad y Beneficios
                    </h4>
                    <p className={`text-xs ${textMuted}`}>
                      Becas activas: {activePerson360.scholarships.join(', ') || 'Ninguna'} · Contratos: {activePerson360.contractsCount} · Inscripciones: {activePerson360.enrollmentsCount}
                    </p>
                    {activePerson360.recentAuditLines.length > 0 && (
                      <ul className="space-y-1 pt-1 border-t border-slate-200 dark:border-white/10">
                        {activePerson360.recentAuditLines.slice(0, 4).map((line, i) => (
                          <li key={i} className={`text-[11px] truncate ${textMuted}`}>
                            {line}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (toolKey === 'semaforo') {
    return (
      <div className="space-y-4">
        <div className={`p-5 ${cardCls} flex flex-wrap items-center justify-between gap-3`}>
          <div>
            <h2 className={`text-lg font-bold ${textPrimary}`}>E. Semáforo Institucional</h2>
            <p className={`text-xs ${textMuted}`}>
              Monitoreo en tiempo real de salud administrativa, financiera, asistencia, personal, infraestructura y cumplimiento.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              exportInstitutionalTablePDF({
                institutionName: identity.commercialName || activeInstitution.name,
                title: 'Reporte Semáforo Institucional (6 Dimensiones)',
                headers: ['Dimensión', 'Estado', 'Puntaje', 'Resumen Ejecutivo'],
                rows: semaforo.map((s) => [s.label, s.status.toUpperCase(), `${s.scorePct}%`, s.summary]),
                filenamePrefix: 'semaforo_institucional',
              })
            }
            className={`${btnSecondaryCls} whitespace-nowrap shrink-0 flex items-center gap-1.5`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar PDF</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {semaforo.map((dim) => {
            const color = getSemaforoColor(dim.status);
            return (
              <div key={dim.key} className={`p-4 ${cardCls} space-y-3`}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className={`text-sm font-bold ${textPrimary}`}>{dim.label}</h3>
                  <span
                    className="text-[11px] font-bold px-2.5 py-0.5 rounded-md uppercase"
                    style={{ backgroundColor: `${color}22`, color }}
                  >
                    {dim.status} · {dim.scorePct}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${dim.scorePct}%`, backgroundColor: color }}
                  />
                </div>
                <p className={`text-xs ${textMuted}`}>{dim.summary}</p>
                {dim.alerts.length > 0 && (
                  <ul className="space-y-1 pt-1 border-t border-slate-200 dark:border-white/10">
                    {dim.alerts.map((al, idx) => (
                      <li key={idx} className="text-[11px] text-amber-500 font-medium">
                        • {al}
                      </li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  onClick={() => onSelectModule(dim.targetModuleKey)}
                  className={`${btnSecondaryCls} w-full flex items-center justify-center gap-1`}
                >
                  <span>Abrir Módulo Asociado</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (toolKey === 'plan_estrategico') {
    return (
      <div className="space-y-4">
        <div className={`p-4 ${cardCls} flex flex-wrap items-center justify-between gap-3`}>
          <div>
            <h2 className={`text-lg font-bold ${textPrimary}`}>
              F. Plan Estratégico Institucional
            </h2>
            <p className={`text-xs ${textMuted}`}>
              Conectado directamente con el motor de Inteligencia Estratégica SportPro (OKRs, KPIs, FODA, PESTEL, BSC y Proyectos).
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateTo('inteligencia_estrategica')}
            className={`${btnSecondaryCls} whitespace-nowrap shrink-0 flex items-center gap-1.5`}
          >
            <span>Abrir Pantalla Completa</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <StrategicIntelligenceModule />
      </div>
    );
  }

  if (toolKey === 'riesgos') {
    const filteredRisks = selectedMatrixCell
      ? bundle.risks.filter(
          (r) => r.probability === selectedMatrixCell.p && r.impact === selectedMatrixCell.i
        )
      : bundle.risks;

    return (
      <div className="space-y-4">
        <div className={`p-5 ${cardCls} flex flex-wrap items-center justify-between gap-3`}>
          <div>
            <h2 className={`text-lg font-bold ${textPrimary}`}>
              G. Gestión de Riesgos Institucionales (Matriz 5×5)
            </h2>
            <p className={`text-xs ${textMuted}`}>
              Evaluación de probabilidad e impacto para riesgos financieros, operativos, legales y de infraestructura.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                exportInstitutionalTableCSV(
                  'matriz_riesgos_institucional',
                  ['Código', 'Título', 'Categoría', 'Probabilidad', 'Impacto', 'Puntaje', 'Nivel', 'Responsable', 'Estado'],
                  bundle.risks.map((r) => [
                    r.code,
                    r.title,
                    r.category,
                    r.probability,
                    r.impact,
                    r.score,
                    r.level,
                    r.ownerName,
                    r.status,
                  ])
                )
              }
              className={`${btnSecondaryCls} whitespace-nowrap shrink-0 flex items-center gap-1`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={() =>
                exportInstitutionalTablePDF({
                  institutionName: identity.commercialName || activeInstitution.name,
                  title: 'Matriz de Riesgos Institucionales',
                  headers: ['Código', 'Riesgo', 'Categoría', 'P×I', 'Nivel', 'Estado'],
                  rows: bundle.risks.map((r) => [
                    r.code,
                    r.title,
                    r.category,
                    `${r.probability}×${r.impact}=${r.score}`,
                    r.level,
                    r.status,
                  ]),
                  filenamePrefix: 'matriz_riesgos',
                })
              }
              className={`${btnSecondaryCls} whitespace-nowrap shrink-0 flex items-center gap-1`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>PDF</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* 5x5 Heatmap */}
          <div className={`lg:col-span-5 p-4 ${cardCls} space-y-3`}>
            <div className="flex items-center justify-between">
              <h3 className={`text-sm font-bold ${textPrimary}`}>Mapa de Calor (Probabilidad × Impacto)</h3>
              {selectedMatrixCell && (
                <button
                  type="button"
                  onClick={() => setSelectedMatrixCell(null)}
                  className="text-xs text-[#C83246] font-semibold cursor-pointer"
                >
                  Limpiar filtro
                </button>
              )}
            </div>
            <div className="space-y-1">
              {[5, 4, 3, 2, 1].map((p) => (
                <div key={p} className="grid grid-cols-6 gap-1 items-center">
                  <div className={`text-[11px] font-bold text-center ${textMuted}`}>P{p}</div>
                  {[1, 2, 3, 4, 5].map((i) => {
                    const score = p * i;
                    const count = bundle.risks.filter(
                      (r) => r.probability === p && r.impact === i
                    ).length;
                    const bg =
                      score >= 16
                        ? 'bg-rose-500/25 border-rose-500/40 text-rose-400'
                        : score >= 10
                        ? 'bg-amber-500/25 border-amber-500/40 text-amber-400'
                        : score >= 5
                        ? 'bg-yellow-500/20 border-yellow-500/30 text-yellow-500'
                        : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-500';
                    const isSel = selectedMatrixCell?.p === p && selectedMatrixCell?.i === i;
                    return (
                      <button
                        key={`${p}_${i}`}
                        type="button"
                        onClick={() =>
                          setSelectedMatrixCell(isSel ? null : { p, i })
                        }
                        className={`h-10 rounded-lg border text-xs font-bold tabular-nums flex items-center justify-center cursor-pointer transition-transform ${bg} ${
                          isSel ? 'ring-2 ring-white scale-105' : ''
                        }`}
                        title={`Probabilidad ${p} × Impacto ${i} = ${score}`}
                      >
                        {count > 0 ? `${count}` : `${score}`}
                      </button>
                    );
                  })}
                </div>
              ))}
              <div className="grid grid-cols-6 gap-1 text-center pt-1">
                <div />
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className={`text-[11px] font-bold ${textMuted}`}>
                    I{i}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Risk Form */}
          <form onSubmit={handleAddRisk} className={`lg:col-span-7 p-4 ${cardCls} space-y-3`}>
            <h3 className={`text-sm font-bold ${textPrimary}`}>Registrar Nuevo Riesgo</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <input
                type="text"
                value={riskForm.title}
                onChange={(e) => setRiskForm({ ...riskForm, title: e.target.value })}
                placeholder="Descripción del riesgo identificado..."
                className={`px-3 py-2 rounded-lg border sm:col-span-2 ${inputCls}`}
              />
              <select
                value={riskForm.category}
                onChange={(e) =>
                  setRiskForm({
                    ...riskForm,
                    category: e.target.value as InstitutionalRiskRecord['category'],
                  })
                }
                className={`px-3 py-2 rounded-lg border ${inputCls}`}
              >
                {RISK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={riskForm.ownerName}
                onChange={(e) => setRiskForm({ ...riskForm, ownerName: e.target.value })}
                placeholder="Responsable de mitigación"
                className={`px-3 py-2 rounded-lg border ${inputCls}`}
              />
              <label className="space-y-1">
                <span className={textMuted}>Probabilidad (1 a 5)</span>
                <select
                  value={riskForm.probability}
                  onChange={(e) =>
                    setRiskForm({
                      ...riskForm,
                      probability: Number(e.target.value) as 1 | 2 | 3 | 4 | 5,
                    })
                  }
                  className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className={textMuted}>Impacto (1 a 5)</span>
                <select
                  value={riskForm.impact}
                  onChange={(e) =>
                    setRiskForm({
                      ...riskForm,
                      impact: Number(e.target.value) as 1 | 2 | 3 | 4 | 5,
                    })
                  }
                  className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <input
                type="text"
                value={riskForm.mitigationPlan}
                onChange={(e) => setRiskForm({ ...riskForm, mitigationPlan: e.target.value })}
                placeholder="Plan de mitigación / acción preventiva..."
                className={`px-3 py-2 rounded-lg border sm:col-span-2 ${inputCls}`}
              />
            </div>
            <button type="submit" className={`${btnPrimaryCls} flex items-center gap-1.5`}>
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar a Matriz de Riesgos</span>
            </button>
          </form>
        </div>

        <div className={`p-4 ${cardCls} space-y-2.5`}>
          {filteredRisks.length === 0 ? (
            <p className={`text-xs text-center py-6 ${textMuted}`}>
              No hay riesgos cargados para el filtro actual.
            </p>
          ) : (
            filteredRisks.map((r) => (
              <div
                key={r.id}
                className={`p-3 rounded-xl border ${subCardCls} flex flex-wrap items-center justify-between gap-3`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold text-[#C83246]">{r.code}</span>
                    <span className={`text-sm font-bold ${textPrimary}`}>{r.title}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-slate-500/15 font-semibold">
                      {r.level} ({r.score})
                    </span>
                  </div>
                  <p className={`text-xs ${textMuted}`}>
                    {r.category} · Resp: {r.ownerName} · Plan: {r.mitigationPlan}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={r.status}
                    onChange={(e) =>
                      void handleRiskStatusChange(
                        r,
                        e.target.value as InstitutionalRiskRecord['status']
                      )
                    }
                    className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                  >
                    <option value="Identificado">Identificado</option>
                    <option value="Mitigando">Mitigando</option>
                    <option value="Controlado">Controlado</option>
                    <option value="Materializado">Materializado</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      void removeRecord(r.id, (prev) => ({
                        ...prev,
                        risks: prev.risks.filter((x) => x.id !== r.id),
                      }))
                    }
                    className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    aria-label="Eliminar riesgo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (toolKey === 'responsabilidades') {
    return (
      <div className="space-y-4">
        <div className={`p-5 ${cardCls} flex flex-wrap items-center justify-between gap-3`}>
          <div>
            <h2 className={`text-lg font-bold ${textPrimary}`}>
              H. Tablero de Responsabilidades Ejecutivas
            </h2>
            <p className={`text-xs ${textMuted}`}>
              Asignación y control de tareas administrativas, fechas límite y responsables de área.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTaskView('kanban')}
              className={`${taskView === 'kanban' ? btnPrimaryCls : btnSecondaryCls} flex items-center gap-1`}
            >
              <Kanban className="w-3.5 h-3.5" />
              <span>Kanban</span>
            </button>
            <button
              type="button"
              onClick={() => setTaskView('tabla')}
              className={`${taskView === 'tabla' ? btnPrimaryCls : btnSecondaryCls} flex items-center gap-1`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Tabla</span>
            </button>
            <button
              type="button"
              onClick={() =>
                exportInstitutionalExcel({
                  institutionName: identity.commercialName || activeInstitution.name,
                  sheetTitle: 'Responsabilidades',
                  headers: ['Título', 'Área', 'Responsable', 'Prioridad', 'Vencimiento', 'Avance %', 'Estado'],
                  rows: bundle.tasks.map((t) => [
                    t.title,
                    t.areaLabel,
                    t.assigneeName,
                    t.priority,
                    t.dueDateISO,
                    t.progressPct,
                    t.status,
                  ]),
                  filenamePrefix: 'tablero_responsabilidades',
                })
              }
              className={`${btnSecondaryCls} flex items-center gap-1`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Excel</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleAddTask} className={`p-4 ${cardCls} grid grid-cols-1 sm:grid-cols-6 gap-2.5 text-xs`}>
          <input
            type="text"
            value={taskForm.title}
            onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
            placeholder="Nueva responsabilidad / tarea institucional..."
            className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputCls}`}
          />
          <input
            type="text"
            value={taskForm.assigneeName}
            onChange={(e) => setTaskForm({ ...taskForm, assigneeName: e.target.value })}
            placeholder="Responsable asignado"
            className={`px-3 py-2 rounded-lg border ${inputCls}`}
          />
          <input
            type="text"
            value={taskForm.areaLabel}
            onChange={(e) => setTaskForm({ ...taskForm, areaLabel: e.target.value })}
            placeholder="Área"
            className={`px-3 py-2 rounded-lg border ${inputCls}`}
          />
          <select
            value={taskForm.priority}
            onChange={(e) =>
              setTaskForm({
                ...taskForm,
                priority: e.target.value as ResponsibilityTaskRecord['priority'],
              })
            }
            className={`px-3 py-2 rounded-lg border ${inputCls}`}
          >
            <option value="Baja">Prioridad Baja</option>
            <option value="Media">Prioridad Media</option>
            <option value="Alta">Prioridad Alta</option>
            <option value="Urgente">Prioridad Urgente</option>
          </select>
          <button type="submit" className={`${btnPrimaryCls} flex items-center justify-center gap-1`}>
            <Plus className="w-3.5 h-3.5" />
            <span>Asignar</span>
          </button>
        </form>

        {taskView === 'kanban' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {TASK_STATUSES.map((colStatus) => {
              const colTasks = bundle.tasks.filter((t) => t.status === colStatus);
              return (
                <div key={colStatus} className={`p-3.5 ${cardCls} space-y-2.5`}>
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
                    <span className={`text-xs font-bold ${textPrimary}`}>{colStatus}</span>
                    <span className={`text-xs font-mono tabular-nums ${textMuted}`}>
                      {colTasks.length}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {colTasks.length === 0 ? (
                      <p className={`text-[11px] py-4 text-center ${textMuted}`}>Sin tareas</p>
                    ) : (
                      colTasks.map((t) => (
                        <div key={t.id} className={`p-3 rounded-xl border ${subCardCls} space-y-2`}>
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                t.priority === 'Urgente'
                                  ? 'bg-rose-500/15 text-rose-500'
                                  : t.priority === 'Alta'
                                  ? 'bg-amber-500/15 text-amber-500'
                                  : 'bg-sky-500/15 text-sky-500'
                              }`}
                            >
                              {t.priority}
                            </span>
                            <span className={`text-[10px] ${textMuted}`}>{t.dueDateISO}</span>
                          </div>
                          <div className={`text-xs font-bold ${textPrimary}`}>{t.title}</div>
                          <div className={`text-[11px] ${textMuted}`}>
                            {t.assigneeName} · {t.areaLabel}
                          </div>
                          <div className="flex items-center justify-between gap-1 pt-1">
                            <select
                              value={t.status}
                              onChange={(e) =>
                                void handleTaskStatusUpdate(
                                  t,
                                  e.target.value as ResponsibilityTaskRecord['status']
                                )
                              }
                              className={`px-2 py-1 rounded border text-[11px] ${inputCls}`}
                            >
                              {TASK_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() =>
                                void removeRecord(t.id, (prev) => ({
                                  ...prev,
                                  tasks: prev.tasks.filter((x) => x.id !== t.id),
                                }))
                              }
                              className="p-1 text-rose-500 hover:bg-rose-500/10 rounded cursor-pointer"
                              aria-label="Eliminar tarea"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className={`p-4 ${cardCls} overflow-x-auto`}>
            <table className="w-full text-xs text-left">
              <thead>
                <tr className={`border-b border-slate-200 dark:border-white/10 ${textMuted}`}>
                  <th className="py-2 pr-3">Tarea</th>
                  <th className="py-2 pr-3">Área</th>
                  <th className="py-2 pr-3">Responsable</th>
                  <th className="py-2 pr-3">Prioridad</th>
                  <th className="py-2 pr-3">Fecha Límite</th>
                  <th className="py-2 pr-3">Estado</th>
                  <th className="py-2 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/5">
                {bundle.tasks.map((t) => (
                  <tr key={t.id}>
                    <td className={`py-2.5 pr-3 font-semibold ${textPrimary}`}>{t.title}</td>
                    <td className={`py-2.5 pr-3 ${textMuted}`}>{t.areaLabel}</td>
                    <td className={`py-2.5 pr-3 ${textMuted}`}>{t.assigneeName}</td>
                    <td className="py-2.5 pr-3">{t.priority}</td>
                    <td className={`py-2.5 pr-3 tabular-nums ${textMuted}`}>{t.dueDateISO}</td>
                    <td className="py-2.5 pr-3">
                      <select
                        value={t.status}
                        onChange={(e) =>
                          void handleTaskStatusUpdate(
                            t,
                            e.target.value as ResponsibilityTaskRecord['status']
                          )
                        }
                        className={`px-2 py-1 rounded border text-xs ${inputCls}`}
                      >
                        {TASK_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          void removeRecord(t.id, (prev) => ({
                            ...prev,
                            tasks: prev.tasks.filter((x) => x.id !== t.id),
                          }))
                        }
                        className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // I. ASISTENTE ADMINISTRATIVO IA
  return (
    <div className="space-y-4">
      <div className={`p-5 ${cardCls} flex flex-wrap items-center justify-between gap-3`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#C83246]/15 text-[#C83246] flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className={`text-lg font-bold ${textPrimary}`}>
              I. Asistente Administrativo IA
            </h2>
            <p className={`text-xs ${textMuted}`}>
              Consultas en lenguaje natural sobre cifras, morosidad, vencimientos, riesgos e informes verificados de tu institución.
            </p>
          </div>
        </div>
      </div>

      <div className={`p-5 ${cardCls} space-y-3`}>
        <div className="flex flex-wrap gap-2">
          {AI_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => void handleRunAIQuery(preset)}
              className={`${btnSecondaryCls} text-left`}
            >
              {preset}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleRunAIQuery();
              }
            }}
            placeholder="Pregunta sobre ingresos, mora, vencimientos, dotación o solicita un resumen directivo..."
            className={`flex-1 px-3.5 py-2.5 rounded-xl border text-xs ${inputCls}`}
          />
          <button
            type="button"
            disabled={aiLoading || !aiPrompt.trim()}
            onClick={() => void handleRunAIQuery()}
            className={`${btnPrimaryCls} whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 disabled:opacity-50`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>{aiLoading ? 'Analizando...' : 'Consultar Datos'}</span>
          </button>
        </div>
      </div>

      {aiResult && (
        <div className={`p-5 ${cardCls} space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-white/10">
            <div>
              <h3 className={`text-sm font-bold ${textPrimary}`}>
                {aiResult.reportTitle || 'Respuesta Ejecutiva'}
              </h3>
              <p className={`text-[11px] ${textMuted}`}>
                Motor: {aiResult.engineUsed === 'gemini-4-hydrogen' ? 'IA Gemini Conectada' : 'Análisis Determinista Local'} · {aiResult.generatedAtISO.slice(0, 16).replace('T', ' ')}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {aiResult.reportMarkdown && (
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(aiResult.reportMarkdown || '');
                    setCopiedMd(true);
                  }}
                  className={`${btnSecondaryCls} flex items-center gap-1`}
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedMd ? 'Copiado' : 'Copiar Markdown'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  exportInstitutionalTablePDF({
                    institutionName: identity.commercialName || activeInstitution.name,
                    title: aiResult.reportTitle || 'Informe Ejecutivo IA',
                    subtitle: `Consulta: ${aiPrompt}`,
                    headers: ['Indicador / Hallazgo', 'Valor', 'Fuente'],
                    rows: aiResult.highlights.map((h) => [h.label, h.value, h.source]),
                    filenamePrefix: 'informe_asistente_admin',
                  })
                }
                className={`${btnSecondaryCls} flex items-center gap-1`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>PDF Ejecutivo</span>
              </button>
            </div>
          </div>

          <p className={`text-sm leading-relaxed ${textPrimary}`}>{aiResult.answer}</p>

          {aiResult.highlights.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {aiResult.highlights.map((h, idx) => (
                <div key={idx} className={`p-3 rounded-xl border ${subCardCls}`}>
                  <div className={`text-[11px] ${textMuted}`}>{h.label}</div>
                  <div className={`text-sm font-bold tabular-nums ${textPrimary}`}>{h.value}</div>
                  <div className={`text-[10px] ${textMuted}`}>{h.source}</div>
                </div>
              ))}
            </div>
          )}

          {aiResult.recommendations.length > 0 && (
            <div className={`p-4 rounded-xl border ${subCardCls} space-y-1.5`}>
              <h4 className={`text-xs font-bold ${textPrimary}`}>Recomendaciones Accionables</h4>
              <ul className="space-y-1">
                {aiResult.recommendations.map((rec, idx) => (
                  <li key={idx} className={`text-xs ${textMuted}`}>
                    {idx + 1}. {rec}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {aiResult.reportMarkdown && (
            <pre
              className={`p-4 rounded-xl border text-xs whitespace-pre-wrap font-mono overflow-x-auto ${subCardCls} ${textMuted}`}
            >
              {aiResult.reportMarkdown}
            </pre>
          )}
        </div>
      )}
    </div>
  );
};
