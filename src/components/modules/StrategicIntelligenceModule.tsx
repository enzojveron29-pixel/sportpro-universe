import React, { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  Compass,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Gauge,
  Grid3x3,
  ShieldCheck,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { AnaliticaHeaderBar } from './analitica/AnaliticaHeaderBar';
import { NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { StrategicToolsSuite } from './strategic/StrategicToolsSuite';
import { StrategicPlanManager } from './strategic/StrategicPlanManager';
import { StrategicAIAssistantPanel } from './strategic/StrategicAIAssistantPanel';
import { StrategicGovernanceTab } from './strategic/StrategicGovernanceTab';
import {
  calculateKpiAttainmentPct,
  calculateObjectiveProgressPct,
  createInitialWorkspace,
  evaluateStrategicAlerts,
} from '../../lib/strategicIntelligencePure';
import {
  EMPTY_STRATEGIC_BUNDLE,
  StrategicLocalBundle,
  appendStrategicAudit,
  canSyncStrategicToFirestore,
  deleteStrategicRecord,
  loadLocalStrategicBundle,
  resolveUserStrategicPermissions,
  saveLocalStrategicBundle,
  saveStrategicPermission,
  saveStrategicRecord,
  subscribeStrategicAuditLogs,
  subscribeStrategicHub,
} from '../../lib/strategicIntelligenceFirestore';
import {
  exportStrategicExcel,
  exportStrategicPDF,
  exportStrategicWord,
} from '../../lib/strategicExporters';
import type {
  OrgEntityType,
  PlanningHorizon,
  StrategicAIReport,
  StrategicAISuggestion,
  StrategicAlertItem,
  StrategicImpactEval,
  StrategicKPI,
  StrategicObjective,
  StrategicPermissionEntry,
  StrategicProject,
  StrategicScenario,
  StrategicScopeType,
  StrategicSportProSnapshot,
  StrategicTask,
  StrategicToolId,
  StrategicToolItem,
  StrategicWorkspace,
  StrategicWorkspaceStatus,
} from '../../types/strategicIntelligence';

type HubMainTab = 'matrices' | 'planificacion' | 'ia' | 'gobernanza';

export const StrategicIntelligenceModule: React.FC = () => {
  const {
    user,
    activeInstitution,
    effectiveRole,
    moduleItems,
    notifications,
    emergencyHistory,
    auditLogs,
    addNotification,
    logAudit,
    requestDoubleConfirm,
    theme,
  } = useSportPro();

  const isDark = theme === 'dark';
  const instId = activeInstitution.id;
  const actorUid = user?.uid || 'local_staff';
  const actorName = user?.displayName || 'Dirección SportPro';

  const [bundle, setBundle] = useState<StrategicLocalBundle>(() =>
    loadLocalStrategicBundle(instId)
  );
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>('');
  const [mainTab, setMainTab] = useState<HubMainTab>('matrices');
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  // Reload tenant-scoped state when switching institution without auto-seeding storage
  useEffect(() => {
    const local = loadLocalStrategicBundle(instId);
    setBundle(local);
    setActiveWorkspaceId(local.workspaces[0]?.id || `ws_${instId}_principal`);
  }, [instId]);

  // Real-time Firestore synchronization (when authenticated & email verified)
  useEffect(() => {
    if (!canSyncStrategicToFirestore() || !instId) return;
    const unsubHub = subscribeStrategicHub(instId, (remote) => {
      setBundle((prev) => {
        const merged: StrategicLocalBundle = {
          workspaces: remote.workspaces.length > 0 ? remote.workspaces : prev.workspaces,
          toolItems: remote.toolItems,
          objectives: remote.objectives,
          projects: remote.projects,
          tasks: remote.tasks,
          kpis: remote.kpis,
          impacts: remote.impacts,
          scenarios: remote.scenarios,
          aiReports: remote.aiReports,
          permissions: remote.permissions,
          audits: prev.audits,
        };
        saveLocalStrategicBundle(instId, merged);
        return merged;
      });
    });

    const unsubAudit = subscribeStrategicAuditLogs(instId, (remoteAudits) => {
      setBundle((prev) => {
        const merged = { ...prev, audits: remoteAudits.length > 0 ? remoteAudits : prev.audits };
        saveLocalStrategicBundle(instId, merged);
        return merged;
      });
    });

    return () => {
      unsubHub();
      unsubAudit();
    };
  }, [instId]);

  const activeWorkspace = useMemo(() => {
    return (
      bundle.workspaces.find((w) => w.id === activeWorkspaceId) ??
      bundle.workspaces[0] ??
      createInitialWorkspace({
        id: `ws_${instId}_principal`,
        institutionId: instId,
        institutionName: activeInstitution.name,
        rubro: activeInstitution.rubro,
        currency: activeInstitution.currency,
        ownerUid: actorUid,
      })
    );
  }, [bundle.workspaces, activeWorkspaceId, instId, activeInstitution, actorUid]);

  // Scoped records for active workspace
  const wsToolItems = useMemo(
    () => bundle.toolItems.filter((i) => i.workspaceId === activeWorkspace.id),
    [bundle.toolItems, activeWorkspace.id]
  );
  const wsObjectives = useMemo(
    () => bundle.objectives.filter((o) => o.workspaceId === activeWorkspace.id),
    [bundle.objectives, activeWorkspace.id]
  );
  const wsProjects = useMemo(
    () => bundle.projects.filter((p) => p.workspaceId === activeWorkspace.id),
    [bundle.projects, activeWorkspace.id]
  );
  const wsTasks = useMemo(
    () => bundle.tasks.filter((t) => t.workspaceId === activeWorkspace.id),
    [bundle.tasks, activeWorkspace.id]
  );
  const wsKpis = useMemo(
    () => bundle.kpis.filter((k) => k.workspaceId === activeWorkspace.id),
    [bundle.kpis, activeWorkspace.id]
  );
  const wsImpacts = useMemo(
    () => bundle.impacts.filter((i) => i.workspaceId === activeWorkspace.id),
    [bundle.impacts, activeWorkspace.id]
  );
  const wsScenarios = useMemo(
    () => bundle.scenarios.filter((s) => s.workspaceId === activeWorkspace.id),
    [bundle.scenarios, activeWorkspace.id]
  );

  // RBAC permissions resolution
  const perms = useMemo(
    () =>
      resolveUserStrategicPermissions({
        role: effectiveRole,
        uid: actorUid,
        permissions: bundle.permissions,
        scopeType: activeWorkspace.scopeType,
        scopeId: activeWorkspace.scopeId,
      }),
    [effectiveRole, actorUid, bundle.permissions, activeWorkspace.scopeType, activeWorkspace.scopeId]
  );

  // Grounded real-time snapshot from SportPro operational data (zero fabricated numbers)
  const snapshot: StrategicSportProSnapshot = useMemo(() => {
    const instItems = moduleItems.filter((m) => m.institutionId === instId && !m.deleted);
    const itemsByArea: Record<string, number> = {};
    const itemsByModule: Record<string, number> = {};
    for (const it of instItems) {
      itemsByArea[it.areaId] = (itemsByArea[it.areaId] || 0) + 1;
      itemsByModule[it.moduleId] = (itemsByModule[it.moduleId] || 0) + 1;
    }

    const instNotifs = notifications.filter(
      (n) => (!n.institutionId || n.institutionId === instId) && n.status !== 'resolved'
    );
    const critNotifs = instNotifs.filter((n) => n.level === 'critical');
    const instEmerg = emergencyHistory.filter((e) => e.institutionId === instId);
    const unresolvedEmerg = instEmerg.filter((e) => e.status !== 'resolved');
    const instAudits = auditLogs.filter((a) => a.institutionId === instId);
    const branches = activeInstitution.branches || [];

    return {
      institutionId: instId,
      institutionName: activeInstitution.name,
      rubro: activeInstitution.rubro,
      plan: activeInstitution.plan,
      currency: activeInstitution.currency,
      branchesCount: branches.length > 0 ? branches.length : 1,
      branchNames: branches.length > 0 ? branches.map((b) => b.name) : [activeInstitution.name],
      totalOperationalItems: instItems.length,
      itemsByArea,
      itemsByModule,
      openNotificationsCount: instNotifs.length,
      criticalNotificationsCount: critNotifs.length,
      notificationTitles: instNotifs.map((n) => n.title),
      emergencyAlertsCount: instEmerg.length,
      unresolvedEmergenciesCount: unresolvedEmerg.length,
      auditLogsCount: instAudits.length,
      recentAuditActions: instAudits.slice(0, 10).map((a) => `${a.action}: ${a.details}`),
      sampleEvidenceItems: instItems.slice(0, 35).map((m) => ({
        id: m.id,
        moduleId: m.moduleId,
        areaId: m.areaId,
        title: m.title,
        status: m.status,
        metricValue: m.metricValue,
        updatedAt: m.updatedAt,
      })),
    };
  }, [activeInstitution, instId, moduleItems, notifications, emergencyHistory, auditLogs]);

  const updateBundle = (updater: (prev: StrategicLocalBundle) => StrategicLocalBundle) => {
    setBundle((prev) => {
      const next = updater(prev);
      saveLocalStrategicBundle(instId, next);
      return next;
    });
  };

  const recordAudit = async (
    action: string,
    targetType: string,
    targetId: string,
    details: string,
    authorizedBy = actorName
  ) => {
    const entry = await appendStrategicAudit({
      institutionId: instId,
      workspaceId: activeWorkspace.id,
      actorUid,
      actorName,
      actorRole: effectiveRole,
      action,
      targetType,
      targetId,
      details,
      authorizedBy,
    });
    updateBundle((prev) => ({
      ...prev,
      audits: [entry, ...prev.audits].slice(0, 150),
    }));
    logAudit(action, 'inteligencia_estrategica', details);
  };

  // Persist workspace helper
  const persistWorkspace = async (ws: StrategicWorkspace) => {
    updateBundle((prev) => {
      const exists = prev.workspaces.some((w) => w.id === ws.id);
      return {
        ...prev,
        workspaces: exists
          ? prev.workspaces.map((w) => (w.id === ws.id ? ws : w))
          : [ws, ...prev.workspaces],
      };
    });
    await saveStrategicRecord({
      institutionId: instId,
      id: ws.id,
      workspaceId: ws.id,
      docKind: 'workspace',
      toolId: 'workspace',
      title: ws.title,
      status: ws.status,
      isLocked: ws.isLocked,
      payload: ws as unknown as Record<string, unknown>,
    });
  };

  // Handlers for 12 Strategic Tools
  const handleSaveToolItem = async (item: StrategicToolItem) => {
    if (!perms.canEdit || activeWorkspace.isLocked) return;
    updateBundle((prev) => {
      const exists = prev.toolItems.some((i) => i.id === item.id);
      return {
        ...prev,
        toolItems: exists
          ? prev.toolItems.map((i) => (i.id === item.id ? item : i))
          : [item, ...prev.toolItems],
      };
    });
    await saveStrategicRecord({
      institutionId: instId,
      id: item.id,
      workspaceId: activeWorkspace.id,
      docKind: 'tool_item',
      toolId: item.toolId,
      title: item.title,
      status: item.status,
      isLocked: false,
      payload: item as unknown as Record<string, unknown>,
    });
    await recordAudit(
      `Matriz ${item.toolId.toUpperCase()}`,
      'tool_item',
      item.id,
      `${item.dimension}: ${item.title}`
    );
  };

  const handleDeleteToolItem = async (item: StrategicToolItem) => {
    if (!perms.canDelete || activeWorkspace.isLocked) return;
    requestDoubleConfirm({
      title: `Eliminar factor de ${item.toolId.toUpperCase()}`,
      description: `Se eliminará "${item.title}" del análisis estratégico actual. Esta acción quedará auditada.`,
      confirmLabel: 'Confirmar Eliminación',
      onConfirm: () => {
        updateBundle((prev) => ({
          ...prev,
          toolItems: prev.toolItems.filter((i) => i.id !== item.id),
        }));
        void deleteStrategicRecord(instId, item.id);
        void recordAudit(
          'Eliminación Factor',
          'tool_item',
          item.id,
          `Eliminado "${item.title}" de ${item.toolId.toUpperCase()}`
        );
      },
    });
  };

  const handleSaveToolConclusion = async (
    toolId: StrategicToolId,
    conclusion: string,
    mainEvidenceNote: string
  ) => {
    if (!perms.canEdit || activeWorkspace.isLocked) return;
    const updated: StrategicWorkspace = {
      ...activeWorkspace,
      toolSummaries: {
        ...activeWorkspace.toolSummaries,
        [toolId]: {
          conclusion,
          mainEvidenceNote,
          updatedAtISO: new Date().toISOString(),
          updatedBy: actorName,
        },
      },
      updatedAtISO: new Date().toISOString(),
    };
    await persistWorkspace(updated);
    await recordAudit(
      `Conclusión ${toolId.toUpperCase()}`,
      'workspace',
      updated.id,
      `Conclusión actualizada (${conclusion.slice(0, 80)})`
    );
  };

  const handleConvertToolItemToObjective = async (item: StrategicToolItem) => {
    if (!perms.canEdit || activeWorkspace.isLocked) return;
    const obj: StrategicObjective = {
      id: `obj_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      institutionId: instId,
      workspaceId: activeWorkspace.id,
      horizon: activeWorkspace.horizon,
      perspective:
        item.dimension === 'Financiera'
          ? 'Financiera'
          : item.dimension === 'Socios y Comunidad'
          ? 'Socios y Comunidad'
          : item.dimension === 'Procesos e Infraestructura'
          ? 'Procesos e Infraestructura'
          : item.dimension === 'Aprendizaje y Talento'
          ? 'Aprendizaje y Talento'
          : 'Deportiva / Misional',
      title: item.title,
      smartDescription: item.smartSpecific || item.description || item.title,
      baseline: item.smartBaseline ?? 0,
      target: item.smartTarget ?? 100,
      currentValue: item.smartBaseline ?? 0,
      unit: item.smartUnit || '%',
      budgetAllocated: 0,
      budgetExecuted: 0,
      startDateISO: new Date().toISOString().slice(0, 10),
      endDateISO: `${new Date().getUTCFullYear()}-12-31`,
      responsibleName: actorName,
      status: 'En Curso',
      approvalStatus: 'Borrador',
      linkedSourceNote: `${item.toolId.toUpperCase()} · ${item.evidenceSource}`,
      isLocked: false,
      createdBy: actorName,
      updatedAtISO: new Date().toISOString(),
    };

    updateBundle((prev) => ({
      ...prev,
      objectives: [obj, ...prev.objectives],
      toolItems: prev.toolItems.map((i) =>
        i.id === item.id ? { ...i, convertedToPlanId: obj.id } : i
      ),
    }));
    await saveStrategicRecord({
      institutionId: instId,
      id: obj.id,
      workspaceId: activeWorkspace.id,
      docKind: 'objective',
      toolId: 'objective',
      title: obj.title,
      status: obj.status,
      isLocked: false,
      payload: obj as unknown as Record<string, unknown>,
    });
    await recordAudit(
      'Conversión a Objetivo',
      'objective',
      obj.id,
      `Convertido desde ${item.toolId.toUpperCase()}: "${item.title}"`
    );
    setMainTab('planificacion');
  };

  // Planning & Budgeting handlers (mandatory double confirmation on expenses/approvals/deletions)
  const handleSaveObjective = async (obj: StrategicObjective, isBudgetChange: boolean) => {
    if (!perms.canEdit || activeWorkspace.isLocked) return;
    const commit = async () => {
      updateBundle((prev) => {
        const exists = prev.objectives.some((o) => o.id === obj.id);
        return {
          ...prev,
          objectives: exists
            ? prev.objectives.map((o) => (o.id === obj.id ? obj : o))
            : [obj, ...prev.objectives],
        };
      });
      await saveStrategicRecord({
        institutionId: instId,
        id: obj.id,
        workspaceId: activeWorkspace.id,
        docKind: 'objective',
        toolId: 'objective',
        title: obj.title,
        status: obj.status,
        isLocked: obj.isLocked,
        payload: obj as unknown as Record<string, unknown>,
      });
      await recordAudit(
        isBudgetChange ? 'Autorización Presupuesto Objetivo' : 'Actualización Objetivo',
        'objective',
        obj.id,
        `${obj.title} · Asignado ${activeWorkspace.currency} ${obj.budgetAllocated} · Ejecutado ${obj.budgetExecuted}`
      );
    };

    if (isBudgetChange) {
      requestDoubleConfirm({
        title: 'Autorizar Movimiento Presupuestario',
        description: `Se registrará asignación de ${activeWorkspace.currency} ${obj.budgetAllocated.toLocaleString('es-AR')} y gasto ejecutado de ${activeWorkspace.currency} ${obj.budgetExecuted.toLocaleString('es-AR')} en "${obj.title}".`,
        confirmLabel: 'Autorizar Presupuesto',
        onConfirm: () => {
          void commit();
        },
      });
    } else {
      await commit();
    }
  };

  const handleDeleteObjective = async (obj: StrategicObjective) => {
    if (!perms.canDelete || activeWorkspace.isLocked) return;
    requestDoubleConfirm({
      title: 'Eliminar Objetivo Estratégico',
      description: `Se eliminará "${obj.title}" y su seguimiento presupuestario.`,
      confirmLabel: 'Eliminar Objetivo',
      onConfirm: () => {
        updateBundle((prev) => ({
          ...prev,
          objectives: prev.objectives.filter((o) => o.id !== obj.id),
        }));
        void deleteStrategicRecord(instId, obj.id);
        void recordAudit('Eliminación Objetivo', 'objective', obj.id, obj.title);
      },
    });
  };

  const handleSaveProject = async (proj: StrategicProject, isBudgetChange: boolean) => {
    if (!perms.canEdit || activeWorkspace.isLocked) return;
    const commit = async () => {
      updateBundle((prev) => {
        const exists = prev.projects.some((p) => p.id === proj.id);
        return {
          ...prev,
          projects: exists
            ? prev.projects.map((p) => (p.id === proj.id ? proj : p))
            : [proj, ...prev.projects],
        };
      });
      await saveStrategicRecord({
        institutionId: instId,
        id: proj.id,
        workspaceId: activeWorkspace.id,
        docKind: 'project',
        toolId: 'project',
        title: proj.title,
        status: proj.status,
        isLocked: proj.isLocked,
        payload: proj as unknown as Record<string, unknown>,
      });
      await recordAudit(
        isBudgetChange ? 'Autorización Proyecto y Presupuesto' : 'Actualización Proyecto',
        'project',
        proj.id,
        `${proj.title} (${proj.progressPct}%)`
      );
    };

    if (isBudgetChange) {
      requestDoubleConfirm({
        title: 'Autorizar Presupuesto de Proyecto',
        description: `Se asignará ${activeWorkspace.currency} ${proj.budgetAllocated.toLocaleString('es-AR')} al proyecto "${proj.title}".`,
        confirmLabel: 'Autorizar Proyecto',
        onConfirm: () => {
          void commit();
        },
      });
    } else {
      await commit();
    }
  };

  const handleDeleteProject = async (proj: StrategicProject) => {
    if (!perms.canDelete || activeWorkspace.isLocked) return;
    requestDoubleConfirm({
      title: 'Eliminar Proyecto Estratégico',
      description: `Se eliminará el proyecto "${proj.title}".`,
      confirmLabel: 'Eliminar Proyecto',
      onConfirm: () => {
        updateBundle((prev) => ({
          ...prev,
          projects: prev.projects.filter((p) => p.id !== proj.id),
        }));
        void deleteStrategicRecord(instId, proj.id);
        void recordAudit('Eliminación Proyecto', 'project', proj.id, proj.title);
      },
    });
  };

  const handleSaveTask = async (task: StrategicTask) => {
    if (!perms.canEdit || activeWorkspace.isLocked) return;
    updateBundle((prev) => {
      const exists = prev.tasks.some((t) => t.id === task.id);
      return {
        ...prev,
        tasks: exists
          ? prev.tasks.map((t) => (t.id === task.id ? task : t))
          : [task, ...prev.tasks],
      };
    });
    await saveStrategicRecord({
      institutionId: instId,
      id: task.id,
      workspaceId: activeWorkspace.id,
      docKind: 'task',
      toolId: 'task',
      title: task.title,
      status: task.status,
      isLocked: false,
      payload: task as unknown as Record<string, unknown>,
    });
    await recordAudit('Tarea Estratégica', 'task', task.id, `${task.title} (${task.status})`);
  };

  const handleDeleteTask = async (task: StrategicTask) => {
    if (!perms.canDelete || activeWorkspace.isLocked) return;
    updateBundle((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== task.id),
    }));
    await deleteStrategicRecord(instId, task.id);
    await recordAudit('Eliminación Tarea', 'task', task.id, task.title);
  };

  const handleSaveKpi = async (kpi: StrategicKPI) => {
    if (!perms.canEdit || activeWorkspace.isLocked) return;
    updateBundle((prev) => {
      const exists = prev.kpis.some((k) => k.id === kpi.id);
      return {
        ...prev,
        kpis: exists ? prev.kpis.map((k) => (k.id === kpi.id ? kpi : k)) : [kpi, ...prev.kpis],
      };
    });
    await saveStrategicRecord({
      institutionId: instId,
      id: kpi.id,
      workspaceId: activeWorkspace.id,
      docKind: 'kpi',
      toolId: 'kpi',
      title: kpi.name,
      status: 'Activo',
      isLocked: false,
      payload: kpi as unknown as Record<string, unknown>,
    });
    await recordAudit('Indicador KPI', 'kpi', kpi.id, `${kpi.name}: ${kpi.currentValue}/${kpi.target} ${kpi.unit}`);
  };

  const handleDeleteKpi = async (kpi: StrategicKPI) => {
    if (!perms.canDelete || activeWorkspace.isLocked) return;
    requestDoubleConfirm({
      title: 'Eliminar Indicador KPI',
      description: `Se eliminará "${kpi.name}" y su serie histórica.`,
      confirmLabel: 'Eliminar KPI',
      onConfirm: () => {
        updateBundle((prev) => ({
          ...prev,
          kpis: prev.kpis.filter((k) => k.id !== kpi.id),
        }));
        void deleteStrategicRecord(instId, kpi.id);
        void recordAudit('Eliminación KPI', 'kpi', kpi.id, kpi.name);
      },
    });
  };

  const handleSaveImpact = async (impact: StrategicImpactEval) => {
    if (!perms.canEdit || activeWorkspace.isLocked) return;
    updateBundle((prev) => ({
      ...prev,
      impacts: [impact, ...prev.impacts],
    }));
    await saveStrategicRecord({
      institutionId: instId,
      id: impact.id,
      workspaceId: activeWorkspace.id,
      docKind: 'impact',
      toolId: 'impact',
      title: impact.targetTitle,
      status: impact.decision,
      isLocked: false,
      payload: impact as unknown as Record<string, unknown>,
    });
    await recordAudit('Evaluación Impacto', 'impact', impact.id, `${impact.targetTitle}: ${impact.impactScore}/10`);
  };

  const handleSaveScenario = async (scenario: StrategicScenario) => {
    if (!perms.canEdit || activeWorkspace.isLocked) return;
    updateBundle((prev) => ({
      ...prev,
      scenarios: [scenario, ...prev.scenarios],
    }));
    await saveStrategicRecord({
      institutionId: instId,
      id: scenario.id,
      workspaceId: activeWorkspace.id,
      docKind: 'scenario',
      toolId: 'scenario',
      title: scenario.name,
      status: scenario.horizon,
      isLocked: false,
      payload: scenario as unknown as Record<string, unknown>,
    });
    await recordAudit('Escenario Estratégico', 'scenario', scenario.id, `${scenario.name} (${scenario.horizon})`);
  };

  const handleDeleteScenario = async (scenario: StrategicScenario) => {
    if (!perms.canDelete || activeWorkspace.isLocked) return;
    updateBundle((prev) => ({
      ...prev,
      scenarios: prev.scenarios.filter((s) => s.id !== scenario.id),
    }));
    await deleteStrategicRecord(instId, scenario.id);
  };

  const handleEmitSportProAlert = (al: StrategicAlertItem) => {
    addNotification({
      title: al.title,
      body: `${al.detail} (${al.sourceRef})`,
      level: al.level,
      category: 'Sistema',
      moduleId: 'inteligencia_estrategica',
      source: `Plan ${activeWorkspace.scopeName}`,
    });
    void recordAudit('Alerta Emitida', 'alert', al.id, al.title);
  };

  // AI handlers
  const handleSaveAiReport = async (report: StrategicAIReport) => {
    updateBundle((prev) => ({
      ...prev,
      aiReports: [report, ...prev.aiReports].slice(0, 20),
    }));
    await saveStrategicRecord({
      institutionId: instId,
      id: report.id,
      workspaceId: activeWorkspace.id,
      docKind: 'ai_brief',
      toolId: report.engineUsed,
      title: report.title,
      status: report.taskType,
      isLocked: false,
      payload: report as unknown as Record<string, unknown>,
    });
    await recordAudit('Análisis Estratégico IA', 'ai_brief', report.id, `${report.engineUsed}: ${report.title}`);
  };

  const handleAdoptSuggestion = async (sug: StrategicAISuggestion) => {
    if (!perms.canEdit || activeWorkspace.isLocked) return;
    const now = new Date().toISOString();
    if (sug.targetKind === 'kpi') {
      await handleSaveKpi({
        id: `kpi_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        institutionId: instId,
        workspaceId: activeWorkspace.id,
        objectiveId: wsObjectives[0]?.id || '',
        name: sug.title,
        formula: sug.suggestedFormula || sug.description,
        unit: sug.suggestedUnit || '%',
        baseline: 0,
        target: 100,
        currentValue: 0,
        frequency: 'Mensual',
        thresholdWarningPct: 70,
        dataSource: sug.sources.join(', ') || 'SportPro',
        responsibleName: actorName,
        history: [],
        updatedAtISO: now,
      });
    } else if (sug.targetKind === 'objective') {
      await handleSaveObjective(
        {
          id: `obj_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          institutionId: instId,
          workspaceId: activeWorkspace.id,
          horizon: activeWorkspace.horizon,
          perspective: 'Deportiva / Misional',
          title: sug.title,
          smartDescription: `${sug.description} — ${sug.rationale}`,
          baseline: 0,
          target: 100,
          currentValue: 0,
          unit: '%',
          budgetAllocated: 0,
          budgetExecuted: 0,
          startDateISO: now.slice(0, 10),
          endDateISO: `${new Date().getUTCFullYear()}-12-31`,
          responsibleName: actorName,
          status: 'En Curso',
          approvalStatus: 'Borrador',
          linkedSourceNote: `Asistente IA (${sug.sources.join(', ')})`,
          isLocked: false,
          createdBy: actorName,
          updatedAtISO: now,
        },
        false
      );
    } else {
      const toolId = sug.toolId || 'came';
      await handleSaveToolItem({
        id: `sti_${toolId}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        institutionId: instId,
        workspaceId: activeWorkspace.id,
        toolId,
        dimension: sug.dimension || (toolId === 'foda' ? 'Debilidades' : 'Corregir Debilidades'),
        title: sug.title,
        description: `${sug.description} (${sug.rationale})`,
        evidenceSource: sug.sources.join(' · ') || 'Asistente IA SportPro',
        confidence: 'Sugerencia',
        status: 'Activo',
        priority: sug.priority,
        responsibleName: actorName,
        createdBy: actorName,
        createdAtISO: now,
        updatedAtISO: now,
      });
    }
  };

  // Governance & Permissions handlers
  const handleCreateWorkspace = async (input: {
    title: string;
    scopeType: StrategicScopeType;
    scopeId: string;
    scopeName: string;
    orgType: OrgEntityType;
    horizon: PlanningHorizon;
    periodLabel: string;
  }) => {
    const ws = createInitialWorkspace({
      id: `ws_${instId}_${Date.now().toString().slice(-6)}`,
      institutionId: instId,
      institutionName: activeInstitution.name,
      rubro: activeInstitution.rubro,
      currency: activeInstitution.currency,
      ownerUid: actorUid,
      scopeType: input.scopeType,
      scopeId: input.scopeId,
      scopeName: input.scopeName,
      horizon: input.horizon,
      periodLabel: input.periodLabel,
    });
    ws.title = input.title;
    ws.orgType = input.orgType;
    await persistWorkspace(ws);
    setActiveWorkspaceId(ws.id);
    await recordAudit('Nuevo Espacio Estratégico', 'workspace', ws.id, `${ws.title} (${ws.scopeType}: ${ws.scopeName})`);
  };

  const handleUpdateWorkspaceGovernance = async (patch: {
    status?: StrategicWorkspaceStatus;
    isLocked?: boolean;
    budgetTotalApproved?: number;
    executiveSummary?: string;
    conclusions?: string;
  }) => {
    const isCritical =
      patch.status === 'Aprobado' ||
      patch.isLocked !== undefined ||
      patch.budgetTotalApproved !== undefined;

    const commit = async () => {
      const now = new Date().toISOString();
      const updated: StrategicWorkspace = {
        ...activeWorkspace,
        ...patch,
        versionNumber:
          patch.status === 'Aprobado'
            ? activeWorkspace.versionNumber + 1
            : activeWorkspace.versionNumber,
        approvedByUid: patch.status === 'Aprobado' ? actorUid : activeWorkspace.approvedByUid,
        approvedByName: patch.status === 'Aprobado' ? actorName : activeWorkspace.approvedByName,
        approvedAtISO: patch.status === 'Aprobado' ? now : activeWorkspace.approvedAtISO,
        updatedAtISO: now,
      };
      await persistWorkspace(updated);
      await recordAudit(
        patch.status === 'Aprobado'
          ? 'Aprobación Oficial de Plan'
          : patch.isLocked !== undefined
          ? patch.isLocked
            ? 'Bloqueo de Plan'
            : 'Desbloqueo de Plan'
          : 'Actualización Gobernanza',
        'workspace',
        updated.id,
        `Estado: ${updated.status} · Bloqueado: ${updated.isLocked} · Presupuesto: ${updated.currency} ${updated.budgetTotalApproved}`
      );
    };

    if (isCritical) {
      requestDoubleConfirm({
        title: 'Confirmar Acción de Gobernanza Estratégica',
        description: `Se modificará estado/bloqueo o presupuesto autorizado del espacio "${activeWorkspace.title}".`,
        confirmLabel: 'Autorizar Cambio',
        onConfirm: () => {
          void commit();
        },
      });
    } else {
      await commit();
    }
  };

  const handleSavePermission = async (entry: StrategicPermissionEntry) => {
    if (!perms.canManagePermissions) return;
    requestDoubleConfirm({
      title: 'Autorizar Cambio de Permisos Estratégicos',
      description: `Se actualizarán los permisos granulares de ${entry.targetName} (${entry.targetRole}) en ámbito ${entry.scopeType}.`,
      confirmLabel: 'Guardar Permisos',
      onConfirm: () => {
        updateBundle((prev) => {
          const exists = prev.permissions.some((p) => p.targetUid === entry.targetUid);
          return {
            ...prev,
            permissions: exists
              ? prev.permissions.map((p) => (p.targetUid === entry.targetUid ? entry : p))
              : [entry, ...prev.permissions],
          };
        });
        void saveStrategicPermission(instId, entry);
        void recordAudit(
          'Cambio de Permisos',
          'permission',
          entry.targetUid,
          `${entry.targetName}: view=${entry.canView}, edit=${entry.canEdit}, approve=${entry.canApprove}, del=${entry.canDelete}`
        );
      },
    });
  };

  // KPI Header aggregations
  const avgObjProgress = useMemo(() => {
    if (wsObjectives.length === 0) return 0;
    return Math.round(
      wsObjectives.reduce((acc, o) => acc + calculateObjectiveProgressPct(o), 0) / wsObjectives.length
    );
  }, [wsObjectives]);

  const avgKpiProgress = useMemo(() => {
    if (wsKpis.length === 0) return 0;
    return Math.round(
      wsKpis.reduce((acc, k) => acc + calculateKpiAttainmentPct(k), 0) / wsKpis.length
    );
  }, [wsKpis]);

  const activeAlertsCount = useMemo(
    () =>
      evaluateStrategicAlerts({
        objectives: wsObjectives,
        projects: wsProjects,
        tasks: wsTasks,
        kpis: wsKpis,
        toolItems: wsToolItems,
      }).length,
    [wsObjectives, wsProjects, wsTasks, wsKpis, wsToolItems]
  );

  const exportPayload = useMemo(
    () => ({
      institutionName: activeInstitution.name,
      institutionInitials: activeInstitution.crestInitials,
      institutionPrimaryColor: activeInstitution.primaryColor,
      institutionLogoUrl: activeInstitution.logoUrl,
      workspace: activeWorkspace,
      snapshot,
      toolItems: wsToolItems,
      objectives: wsObjectives,
      projects: wsProjects,
      tasks: wsTasks,
      kpis: wsKpis,
      impacts: wsImpacts,
      scenarios: wsScenarios,
      latestAiReport: bundle.aiReports[0] ?? null,
      audits: bundle.audits,
    }),
    [
      activeInstitution,
      activeWorkspace,
      snapshot,
      wsToolItems,
      wsObjectives,
      wsProjects,
      wsTasks,
      wsKpis,
      wsImpacts,
      wsScenarios,
      bundle.aiReports,
      bundle.audits,
    ]
  );

  const runExport = async (kind: 'pdf' | 'word' | 'excel') => {
    setExportStatus(`Generando documento ${kind.toUpperCase()}...`);
    try {
      if (kind === 'pdf') await exportStrategicPDF(exportPayload);
      if (kind === 'word') await exportStrategicWord(exportPayload);
      if (kind === 'excel') await exportStrategicExcel(exportPayload);
      setExportStatus(`Documento ${kind.toUpperCase()} descargado.`);
      await recordAudit(`Exportación ${kind.toUpperCase()}`, 'export', activeWorkspace.id, activeWorkspace.title);
    } catch (err) {
      setExportStatus(
        err instanceof Error ? `Error exportando ${kind.toUpperCase()}: ${err.message}` : 'Error en exportación'
      );
    }
  };

  if (!perms.canView) {
    return (
      <div className="space-y-4">
        <AnaliticaHeaderBar moduleId="inteligencia_estrategica" isDark={isDark} />
        <div className="sp-neon-card p-6 text-center space-y-2">
          <h3 className="font-display text-base font-bold text-rose-500">Acceso Restringido</h3>
          <p className="text-xs text-slate-400">
            Tu perfil actual no posee permiso de consulta en el Centro de Inteligencia y Planificación Estratégica para este ámbito.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <AnaliticaHeaderBar moduleId="inteligencia_estrategica" isDark={isDark} />

      {/* Top 4 KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <NeonKpiCard
          label="Matrices Documentadas"
          value={wsToolItems.length}
          secondaryValue="12 marcos"
          subtitle={`${activeWorkspace.scopeType}: ${activeWorkspace.scopeName}`}
          accentColor="#C83246"
          icon={<Grid3x3 className="w-4 h-4" />}
          onClick={() => setMainTab('matrices')}
          helpId="inteligencia_estrategica.kpi_matrices"
        />
        <NeonKpiCard
          label="Avance Objetivos"
          value={`${avgObjProgress}%`}
          secondaryValue={`${wsObjectives.length} metas`}
          subtitle={`Horizonte ${activeWorkspace.horizon} (${activeWorkspace.periodLabel})`}
          accentColor="#3B7DDD"
          icon={<FolderKanban className="w-4 h-4" />}
          onClick={() => setMainTab('planificacion')}
          helpId="inteligencia_estrategica.kpi_objetivos"
        />
        <NeonKpiCard
          label="Cumplimiento KPIs"
          value={`${avgKpiProgress}%`}
          secondaryValue={`${wsKpis.length} KPIs`}
          subtitle={`${activeAlertsCount} alerta(s) estratégica(s)`}
          accentColor="#735EC2"
          icon={<Gauge className="w-4 h-4" />}
          onClick={() => setMainTab('planificacion')}
          helpId="inteligencia_estrategica.kpi_kpis"
        />
        <NeonKpiCard
          label="Datos SportPro Auditados"
          value={snapshot.totalOperationalItems}
          secondaryValue={`${snapshot.openNotificationsCount} alertas`}
          subtitle={`Estado plan: ${activeWorkspace.status}${activeWorkspace.isLocked ? ' · Bloqueado' : ''}`}
          accentColor="#2E8B6D"
          icon={<Compass className="w-4 h-4" />}
          onClick={() => setMainTab('ia')}
          helpId="inteligencia_estrategica.kpi_auditados"
        />
      </div>

      {/* Workspace Scope + Professional Exports Bar */}
      <div
        className={`rounded-2xl border p-3.5 flex flex-wrap items-center justify-between gap-3 ${
          isDark ? 'bg-[#0F141F]/95 border-white/10 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-mono text-slate-500 uppercase">Espacio Activo:</span>
          <select
            value={activeWorkspace.id}
            onChange={(e) => setActiveWorkspaceId(e.target.value)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold ${
              isDark ? 'bg-[#090D16] border-white/15 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
            }`}
          >
            {bundle.workspaces.map((ws) => (
              <option key={ws.id} value={ws.id}>
                [{ws.scopeType.toUpperCase()}] {ws.title} · {ws.horizon} ({ws.status})
              </option>
            ))}
          </select>
          <span className="text-[11px] font-mono text-rose-500 font-bold">
            {activeWorkspace.orgType}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => void runExport('pdf')}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Informe PDF</span>
            </button>
            <HelpInfoButton helpId="inteligencia_estrategica.btn_pdf" label="Informe PDF" size="xs" />
          </div>
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => void runExport('word')}
              className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Word (.docx)</span>
            </button>
            <HelpInfoButton helpId="inteligencia_estrategica.btn_word" label="Exportar Word" size="xs" />
          </div>
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => void runExport('excel')}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Excel (.xlsx)</span>
            </button>
            <HelpInfoButton helpId="inteligencia_estrategica.btn_excel" label="Exportar Excel" size="xs" />
          </div>
        </div>
      </div>

      {exportStatus && (
        <div className="rounded-xl border border-sky-500/40 bg-sky-500/10 px-4 py-2 text-xs text-sky-400 font-semibold">
          {exportStatus}
        </div>
      )}

      {/* 4 Main Module Tabs */}
      <div
        className={`rounded-2xl border p-2 flex flex-wrap items-center gap-1.5 ${
          isDark ? 'bg-[#0F141F]/95 border-white/10' : 'bg-white border-slate-200'
        }`}
      >
        {(
          [
            { id: 'matrices', label: '12 Herramientas y Matrices', icon: Grid3x3 },
            { id: 'planificacion', label: 'Planificación, KPIs e Impacto', icon: FolderKanban },
            { id: 'ia', label: 'Asistente Estratégico IA', icon: Bot },
            { id: 'gobernanza', label: 'Ámbitos, Permisos y Auditoría', icon: ShieldCheck },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = mainTab === tab.id;
          return (
            <div key={tab.id} className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setMainTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition ${
                  active
                    ? 'bg-rose-600 text-white shadow-sm shadow-rose-500/25'
                    : isDark
                    ? 'text-slate-300 hover:bg-white/5'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
              <HelpInfoButton helpId={`inteligencia_estrategica.tab_${tab.id}`} label={tab.label} size="xs" />
            </div>
          );
        })}
      </div>

      {/* Tab Content */}
      {mainTab === 'matrices' && (
        <StrategicToolsSuite
          workspace={activeWorkspace}
          snapshot={snapshot}
          toolItems={wsToolItems}
          objectives={wsObjectives}
          canEdit={perms.canEdit}
          canDelete={perms.canDelete}
          isLocked={activeWorkspace.isLocked}
          isDark={isDark}
          actorName={actorName}
          onSaveItem={handleSaveToolItem}
          onDeleteItem={handleDeleteToolItem}
          onSaveConclusion={handleSaveToolConclusion}
          onConvertToObjective={handleConvertToolItemToObjective}
        />
      )}

      {mainTab === 'planificacion' && (
        <StrategicPlanManager
          workspace={activeWorkspace}
          toolItems={wsToolItems}
          objectives={wsObjectives}
          projects={wsProjects}
          tasks={wsTasks}
          kpis={wsKpis}
          impacts={wsImpacts}
          scenarios={wsScenarios}
          canEdit={perms.canEdit}
          canApprove={perms.canApprove}
          canDelete={perms.canDelete}
          isLocked={activeWorkspace.isLocked}
          isDark={isDark}
          actorName={actorName}
          onChangeHorizon={async (horizon) => {
            if (!perms.canEdit || activeWorkspace.isLocked) return;
            await persistWorkspace({
              ...activeWorkspace,
              horizon,
              updatedAtISO: new Date().toISOString(),
            });
          }}
          onSaveObjective={handleSaveObjective}
          onDeleteObjective={handleDeleteObjective}
          onSaveProject={handleSaveProject}
          onDeleteProject={handleDeleteProject}
          onSaveTask={handleSaveTask}
          onDeleteTask={handleDeleteTask}
          onSaveKpi={handleSaveKpi}
          onDeleteKpi={handleDeleteKpi}
          onSaveImpact={handleSaveImpact}
          onSaveScenario={handleSaveScenario}
          onDeleteScenario={handleDeleteScenario}
          onEmitSportProAlert={handleEmitSportProAlert}
        />
      )}

      {mainTab === 'ia' && (
        <StrategicAIAssistantPanel
          workspace={activeWorkspace}
          snapshot={snapshot}
          toolItems={wsToolItems}
          objectives={wsObjectives}
          projects={wsProjects}
          tasks={wsTasks}
          kpis={wsKpis}
          impacts={wsImpacts}
          scenarios={wsScenarios}
          aiReports={bundle.aiReports}
          canEdit={perms.canEdit}
          isLocked={activeWorkspace.isLocked}
          isDark={isDark}
          onSaveReport={handleSaveAiReport}
          onAdoptSuggestion={handleAdoptSuggestion}
          onApplyExecutiveDraft={async (draftText, mode) => {
            await handleUpdateWorkspaceGovernance(
              mode === 'summary'
                ? { executiveSummary: draftText }
                : { conclusions: draftText }
            );
          }}
        />
      )}

      {mainTab === 'gobernanza' && (
        <StrategicGovernanceTab
          institutionId={instId}
          institutionName={activeInstitution.name}
          branches={activeInstitution.branches || []}
          workspaces={bundle.workspaces}
          activeWorkspace={activeWorkspace}
          permissions={bundle.permissions}
          audits={bundle.audits}
          canApprove={perms.canApprove}
          canManagePermissions={perms.canManagePermissions}
          isDark={isDark}
          actorName={actorName}
          onSelectWorkspace={setActiveWorkspaceId}
          onCreateWorkspace={handleCreateWorkspace}
          onUpdateWorkspaceGovernance={handleUpdateWorkspaceGovernance}
          onSavePermission={handleSavePermission}
        />
      )}
    </div>
  );
};
