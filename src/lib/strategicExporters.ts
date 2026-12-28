import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AlignmentType,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import ExcelJS from 'exceljs';
import crestEmblemImg from '../assets/images/sportpro_crest_emblem_1796738274937.jpg';
import {
  STRATEGIC_TOOLS_CATALOG,
  calculateKpiAttainmentPct,
  calculateObjectiveProgressPct,
  calculatePorterSummary,
  calculateRiskMetrics,
  classifyBcgQuadrant,
  classifyVrioItem,
} from './strategicIntelligencePure';
import type {
  StrategicAIReport,
  StrategicAuditEntry,
  StrategicImpactEval,
  StrategicKPI,
  StrategicObjective,
  StrategicProject,
  StrategicScenario,
  StrategicSportProSnapshot,
  StrategicTask,
  StrategicToolItem,
  StrategicWorkspace,
} from '../types/strategicIntelligence';

export interface StrategicExportPayload {
  institutionName: string;
  institutionInitials: string;
  institutionPrimaryColor: string;
  institutionLogoUrl?: string;
  workspace: StrategicWorkspace;
  snapshot: StrategicSportProSnapshot;
  toolItems: StrategicToolItem[];
  objectives: StrategicObjective[];
  projects: StrategicProject[];
  tasks: StrategicTask[];
  kpis: StrategicKPI[];
  impacts: StrategicImpactEval[];
  scenarios: StrategicScenario[];
  latestAiReport?: StrategicAIReport | null;
  audits: StrategicAuditEntry[];
}

interface RasterAsset {
  dataUrl: string;
  bytes: Uint8Array;
  width: number;
  height: number;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1800);
}

function canvasToRaster(canvas: HTMLCanvasElement): RasterAsset {
  const dataUrl = canvas.toDataURL('image/png');
  const bin = atob(dataUrl.split(',')[1]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return { dataUrl, bytes, width: canvas.width, height: canvas.height };
}

async function resolveCrestAsset(
  logoUrl: string | undefined,
  initials: string,
  primaryColor: string
): Promise<RasterAsset> {
  const candidates = [logoUrl, crestEmblemImg].filter(Boolean) as string[];
  for (const src of candidates) {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Crest load error'));
        el.src = src;
      });
      const canvas = document.createElement('canvas');
      canvas.width = 160;
      canvas.height = 160;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#0B0E14';
        ctx.fillRect(0, 0, 160, 160);
        ctx.drawImage(img, 0, 0, 160, 160);
        return canvasToRaster(canvas);
      }
    } catch {
      // Fallback to crisp vector crest below
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0B0E14';
  ctx.fillRect(0, 0, 160, 160);
  ctx.fillStyle = primaryColor || '#C83246';
  ctx.beginPath();
  ctx.moveTo(80, 14);
  ctx.lineTo(142, 34);
  ctx.lineTo(132, 98);
  ctx.quadraticCurveTo(80, 146, 80, 146);
  ctx.quadraticCurveTo(28, 98, 28, 98);
  ctx.lineTo(18, 34);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((initials || 'SP').slice(0, 3).toUpperCase(), 80, 82);
  return canvasToRaster(canvas);
}

// ============================================================================
// OFFSCREEN ANALYTICS CHART RENDERERS FOR PDF & WORD EMBEDDING
// ============================================================================

function renderPorterChartPng(toolItems: StrategicToolItem[]): RasterAsset {
  const canvas = document.createElement('canvas');
  canvas.width = 760;
  canvas.height = 310;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0F141F';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#C83246';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, canvas.width - 2, canvas.height - 2);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('CINCO FUERZAS DE PORTER — INTENSIDAD COMPETITIVA (1 a 5)', 24, 34);

  const summary = calculatePorterSummary(toolItems);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '12px sans-serif';
  ctx.fillText(
    `Intensidad promedio: ${summary.overallIntensity}/5 · Atractivo del sector: ${summary.attractivenessLabel}`,
    24,
    54
  );

  const startY = 82;
  const rowH = 42;
  const labelW = 285;
  const barMaxW = 390;

  summary.byForce.forEach((f, idx) => {
    const y = startY + idx * rowH;
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '12px sans-serif';
    ctx.fillText(f.force.slice(0, 38), 24, y + 16);

    ctx.fillStyle = '#1E293B';
    ctx.fillRect(labelW, y + 2, barMaxW, 20);

    const ratio = Math.min(1, Math.max(0, f.avgScore / 5));
    ctx.fillStyle = f.avgScore >= 3.8 ? '#C83246' : f.avgScore >= 2.6 ? '#C96846' : '#2E8B6D';
    ctx.fillRect(labelW, y + 2, Math.round(barMaxW * ratio), 20);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`${f.avgScore.toFixed(1)} (${f.count})`, labelW + barMaxW + 14, y + 16);
  });

  return canvasToRaster(canvas);
}

function renderRiskHeatmapPng(toolItems: StrategicToolItem[]): RasterAsset {
  const canvas = document.createElement('canvas');
  canvas.width = 760;
  canvas.height = 330;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0F141F';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#C83246';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, canvas.width - 2, canvas.height - 2);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('MATRIZ DE RIESGOS 5×5 (PROBABILIDAD × IMPACTO)', 24, 34);

  const risks = toolItems.filter((i) => i.toolId === 'riesgos');
  const gridLeft = 90;
  const gridTop = 64;
  const cellW = 72;
  const cellH = 42;

  for (let prob = 5; prob >= 1; prob--) {
    const row = 5 - prob;
    ctx.fillStyle = '#CBD5E1';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`P=${prob}`, 36, gridTop + row * cellH + 25);

    for (let imp = 1; imp <= 5; imp++) {
      const col = imp - 1;
      const score = prob * imp;
      const bg =
        score >= 15
          ? 'rgba(217, 20, 47, 0.52)'
          : score >= 9
          ? 'rgba(249, 115, 22, 0.42)'
          : score >= 4
          ? 'rgba(234, 179, 8, 0.30)'
          : 'rgba(34, 197, 94, 0.25)';

      const x = gridLeft + col * cellW;
      const y = gridTop + row * cellH;
      ctx.fillStyle = bg;
      ctx.fillRect(x, y, cellW - 3, cellH - 3);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, cellW - 3, cellH - 3);

      const countInCell = risks.filter((r) => {
        const calc = calculateRiskMetrics(r.urgencyOrProbScore, r.impactScore);
        return calc.probability === prob && calc.impact === imp;
      }).length;

      ctx.fillStyle = countInCell > 0 ? '#FFFFFF' : '#94A3B8';
      ctx.font = countInCell > 0 ? 'bold 13px monospace' : '10px monospace';
      ctx.fillText(countInCell > 0 ? `${score} (${countInCell})` : String(score), x + 10, y + 25);
    }
  }

  for (let imp = 1; imp <= 5; imp++) {
    ctx.fillStyle = '#CBD5E1';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`I=${imp}`, gridLeft + (imp - 1) * cellW + 22, gridTop + 5 * cellH + 18);
  }

  // Right-side summary counts
  const counts = { Crítico: 0, Alto: 0, Medio: 0, Bajo: 0 };
  risks.forEach((r) => {
    const m = calculateRiskMetrics(r.urgencyOrProbScore, r.impactScore);
    counts[m.severity] += 1;
  });

  const panelX = 480;
  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`Resumen (${risks.length} riesgos)`, panelX, 86);
  const rows: Array<[string, number, string]> = [
    ['Crítico (15–25)', counts.Crítico, '#B63A4E'],
    ['Alto (9–14)', counts.Alto, '#C96846'],
    ['Medio (4–8)', counts.Medio, '#C68A32'],
    ['Bajo (1–3)', counts.Bajo, '#2E8B6D'],
  ];
  rows.forEach(([label, val, col], idx) => {
    const ry = 118 + idx * 36;
    ctx.fillStyle = col;
    ctx.fillRect(panelX, ry - 11, 14, 14);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '12px sans-serif';
    ctx.fillText(`${label}: ${val}`, panelX + 24, ry);
  });

  return canvasToRaster(canvas);
}

function renderBudgetAndKpiChartPng(
  objectives: StrategicObjective[],
  kpis: StrategicKPI[],
  currency: string
): RasterAsset {
  const canvas = document.createElement('canvas');
  canvas.width = 760;
  canvas.height = 310;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0F141F';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#3B7DDD';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, canvas.width - 2, canvas.height - 2);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`EJECUCIÓN PRESUPUESTARIA Y CUMPLIMIENTO KPI (${currency})`, 24, 34);

  const items = objectives.slice(0, 5);
  if (items.length === 0 && kpis.length === 0) {
    ctx.fillStyle = '#94A3B8';
    ctx.font = '13px sans-serif';
    ctx.fillText('Sin objetivos presupuestados ni KPIs cuantitativos cargados aún.', 24, 140);
    return canvasToRaster(canvas);
  }

  const maxBgt = Math.max(
    1,
    ...items.map((o) => Math.max(o.budgetAllocated || 0, o.budgetExecuted || 0))
  );

  items.forEach((o, idx) => {
    const y = 70 + idx * 44;
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '11px sans-serif';
    ctx.fillText(o.title.slice(0, 32), 24, y + 14);

    const allocW = Math.round(((o.budgetAllocated || 0) / maxBgt) * 260);
    const execW = Math.round(((o.budgetExecuted || 0) / maxBgt) * 260);

    ctx.fillStyle = '#334155';
    ctx.fillRect(240, y, allocW, 10);
    ctx.fillStyle = o.budgetExecuted > o.budgetAllocated ? '#C83246' : '#2E8B6D';
    ctx.fillRect(240, y + 12, execW, 10);

    const pct = calculateObjectiveProgressPct(o);
    ctx.fillStyle = '#5A9BE2';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`Avance ${pct}% | ${o.budgetExecuted}/${o.budgetAllocated}`, 516, y + 15);
  });

  if (kpis.length > 0) {
    const avgKpi = Math.round(
      kpis.reduce((acc, k) => acc + calculateKpiAttainmentPct(k), 0) / kpis.length
    );
    ctx.fillStyle = '#735EC2';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`Cumplimiento medio KPIs (${kpis.length} activos): ${avgKpi}%`, 24, 292);
  }

  return canvasToRaster(canvas);
}

// ============================================================================
// PDF EXPORTER (jsPDF + autoTable + Charts + Institutional Crest)
// ============================================================================

export async function exportStrategicPDF(payload: StrategicExportPayload): Promise<void> {
  const {
    institutionName,
    institutionInitials,
    institutionPrimaryColor,
    institutionLogoUrl,
    workspace,
    snapshot,
    toolItems,
    objectives,
    projects,
    tasks,
    kpis,
    impacts,
    scenarios,
    latestAiReport,
    audits,
  } = payload;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = 38;

  const crest = await resolveCrestAsset(
    institutionLogoUrl,
    institutionInitials,
    institutionPrimaryColor
  );
  const porterChart = renderPorterChartPng(toolItems);
  const riskChart = renderRiskHeatmapPng(toolItems);
  const bgtChart = renderBudgetAndKpiChartPng(objectives, kpis, workspace.currency);

  // 1) PORTADA INSTITUCIONAL Y ESCUDO
  doc.setFillColor(11, 14, 20);
  doc.rect(0, 0, pageW, pageH, 'F');
  doc.setFillColor(217, 20, 47);
  doc.rect(0, 0, pageW, 12, 'F');

  doc.addImage(crest.dataUrl, 'PNG', marginX, 48, 78, 78);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('CENTRO DE INTELIGENCIA Y PLANIFICACIÓN ESTRATÉGICA · SPORTPRO', marginX + 96, 68);
  doc.setFontSize(22);
  doc.text(institutionName.toUpperCase(), marginX + 96, 98, { maxWidth: pageW - marginX * 2 - 96 });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(203, 213, 225);
  doc.text(`${snapshot.rubro} · Plan ${snapshot.plan}`, marginX + 96, 126);

  doc.setDrawColor(217, 20, 47);
  doc.line(marginX, 152, pageW - marginX, 152);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(workspace.title, marginX, 198, { maxWidth: pageW - marginX * 2 });

  autoTable(doc, {
    startY: 238,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    styles: {
      fontSize: 9.5,
      cellPadding: 7,
      fillColor: [19, 25, 38],
      textColor: [241, 245, 249],
      lineColor: [51, 65, 85],
    },
    columnStyles: {
      0: { fontStyle: 'bold', textColor: [248, 113, 113], cellWidth: 165 },
    },
    body: [
      ['Ámbito / Alcance', `${workspace.scopeType.toUpperCase()} · ${workspace.scopeName}`],
      ['Tipo Organizacional', workspace.orgType],
      ['Horizonte Temporal', `${workspace.horizon} (${workspace.periodLabel})`],
      ['Estado y Gobernanza', `${workspace.status}${workspace.isLocked ? ' (Bloqueado/Aprobado)' : ''}`],
      ['Presupuesto Total Plan', `${workspace.currency} ${workspace.budgetTotalApproved.toLocaleString('es-AR')}`],
      ['Aprobación Directiva', workspace.approvedByName ? `${workspace.approvedByName} (${workspace.approvedAtISO?.slice(0, 10) || ''})` : 'Pendiente de aprobación'],
      ['Fecha de Emisión', new Date().toLocaleDateString('es-AR')],
    ],
  });

  // 2) ÍNDICE
  doc.addPage();
  let y = 44;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('ÍNDICE DEL INFORME ESTRATÉGICO', marginX, y);
  y += 16;

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'striped',
    head: [['Sección', 'Contenido']],
    headStyles: { fillColor: [143, 8, 28], textColor: [255, 255, 255] },
    styles: { fontSize: 9, cellPadding: 5 },
    body: [
      ['1. Diagnóstico y Evidencia SportPro', 'Situación real de la institución, registros operativos, alertas y resumen ejecutivo.'],
      ['2. Matrices Estratégicas (12 Herramientas)', 'FODA, PESTEL, CAME, Porter, VRIO, BCG, Ansoff, BSC, SMART, Riesgos, Stakeholders y Canvas.'],
      ['3. Análisis Gráfico e Indicadores', 'Gráficos de Fuerzas de Porter, Mapa de Riesgos 5×5 y Ejecución Presupuestaria / KPIs.'],
      ['4. Plan Estratégico y Presupuesto', 'Objetivos, Proyectos, Tareas, Responsables, Fechas de Ejecución y Presupuestos.'],
      ['5. KPIs, Impacto y Escenarios', 'Mediciones de cumplimiento, evaluaciones de impacto y comparación de escenarios.'],
      ['6. Conclusiones y Recomendaciones IA', 'Conclusiones directivas, hallazgos comprobados, estimaciones y brechas detectadas.'],
      ['7. Gobernanza y Auditoría', 'Historial de autorizaciones, aprobaciones y cambios relevantes.'],
    ],
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;

  // 3) DIAGNÓSTICO
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('1. DIAGNÓSTICO INSTITUCIONAL Y DATOS VERIFICADOS SPORTPRO', marginX, y);
  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const diagText =
    workspace.executiveSummary.trim() ||
    `Diagnóstico ejecutado sobre ${snapshot.institutionName} (${snapshot.branchesCount} sede/s, ${snapshot.totalOperationalItems} registros operativos activos en SportPro y ${snapshot.openNotificationsCount} alertas abiertas).`;
  const splitDiag = doc.splitTextToSize(diagText, pageW - marginX * 2);
  doc.text(splitDiag, marginX, y);
  y += splitDiag.length * 12 + 12;

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    head: [['Indicador Verificado SportPro', 'Valor', 'Fuente']],
    headStyles: { fillColor: [15, 23, 42] },
    styles: { fontSize: 8.5 },
    body: [
      ['Sedes registradas', String(snapshot.branchesCount), 'Configuración Institucional'],
      ['Registros operativos activos', String(snapshot.totalOperationalItems), 'Módulos SportPro (moduleItems)'],
      ['Alertas abiertas (críticas)', `${snapshot.openNotificationsCount} (${snapshot.criticalNotificationsCount})`, 'Centro de Alertas'],
      ['Incidentes emergencia activos', String(snapshot.unresolvedEmergenciesCount), 'Emergencias SOS'],
      ['Factores estratégicos cargados', String(toolItems.length), 'Centro Estratégico'],
    ],
  });

  // 4) MATRICES (12 HERRAMIENTAS)
  doc.addPage();
  y = 44;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('2. MATRICES Y HERRAMIENTAS ESTRATÉGICAS (12 MARCOS)', marginX, y);
  y += 14;

  for (const meta of STRATEGIC_TOOLS_CATALOG) {
    const items = toolItems.filter((i) => i.toolId === meta.id);
    if (y > pageH - 130) {
      doc.addPage();
      y = 44;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(143, 8, 28);
    doc.text(`${meta.shortName} — ${meta.title} (${items.length})`, marginX, y);
    y += 12;

    const toolConcl = workspace.toolSummaries[meta.id]?.conclusion?.trim();
    if (toolConcl) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      const lines = doc.splitTextToSize(`Conclusión: ${toolConcl}`, pageW - marginX * 2);
      doc.text(lines, marginX, y);
      y += lines.length * 10 + 4;
    }

    if (items.length > 0) {
      autoTable(doc, {
        startY: y,
        margin: { left: marginX, right: marginX },
        theme: 'grid',
        head: [['Dimensión', 'Factor / Elemento', 'Evidencia y Fuente', 'Confianza', 'Detalle']],
        headStyles: { fillColor: [30, 41, 59], fontSize: 8 },
        styles: { fontSize: 8, cellPadding: 4 },
        body: items.map((it) => {
          let extra = `Prio: ${it.priority}`;
          if (meta.id === 'vrio') extra = classifyVrioItem(it).tier;
          if (meta.id === 'bcg') extra = classifyBcgQuadrant(it.powerOrShareScore, it.growthRatePct);
          if (meta.id === 'riesgos') {
            const rm = calculateRiskMetrics(it.urgencyOrProbScore, it.impactScore);
            extra = `${rm.severity} (${rm.score}/25)`;
          }
          if (meta.id === 'porter') extra = `Fuerza ${it.impactScore ?? 3}/5`;
          return [it.dimension, it.title, it.evidenceSource || 'Sin fuente declarada', it.confidence, extra];
        }),
      });
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14;
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Sin elementos cargados todavía en esta herramienta.', marginX, y + 2);
      y += 16;
    }
  }

  // 5) GRÁFICOS VISUALES
  doc.addPage();
  y = 44;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('3. GRÁFICOS ANALÍTICOS Y MATRICES VISUALES', marginX, y);
  y += 14;
  const chartW = pageW - marginX * 2;
  const chartH = Math.round((chartW * 310) / 760);
  doc.addImage(porterChart.dataUrl, 'PNG', marginX, y, chartW, chartH);
  y += chartH + 16;
  doc.addImage(riskChart.dataUrl, 'PNG', marginX, y, chartW, Math.round((chartW * 330) / 760));

  doc.addPage();
  y = 44;
  doc.addImage(bgtChart.dataUrl, 'PNG', marginX, y, chartW, chartH);
  y += chartH + 22;

  // 6) PLAN ESTRATÉGICO, PROYECTOS Y TAREAS
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('4. PLAN ESTRATÉGICO, PRESUPUESTOS, PROYECTOS Y TAREAS', marginX, y);
  y += 12;

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    head: [['Objetivo', 'Perspectiva', 'Avance', 'Presup. Asignado', 'Ejecutado', 'Plazo', 'Estado']],
    headStyles: { fillColor: [143, 8, 28], fontSize: 8 },
    styles: { fontSize: 8, cellPadding: 4 },
    body:
      objectives.length > 0
        ? objectives.map((o) => [
            o.title,
            o.perspective,
            `${calculateObjectiveProgressPct(o)}%`,
            `${workspace.currency} ${o.budgetAllocated.toLocaleString('es-AR')}`,
            `${workspace.currency} ${o.budgetExecuted.toLocaleString('es-AR')}`,
            o.endDateISO,
            `${o.status} (${o.approvalStatus})`,
          ])
        : [['Sin objetivos registrados', '-', '-', '-', '-', '-', '-']],
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14;

  if (projects.length > 0 || tasks.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'striped',
      head: [['Proyecto / Tarea', 'Responsable', 'Fechas', 'Avance', 'Estado']],
      headStyles: { fillColor: [30, 41, 59], fontSize: 8 },
      styles: { fontSize: 8, cellPadding: 4 },
      body: [
        ...projects.map((p) => [
          `[Proyecto] ${p.title}`,
          p.responsibleName,
          `${p.startDateISO} → ${p.endDateISO}`,
          `${p.progressPct}%`,
          p.status,
        ]),
        ...tasks.map((t) => [
          `[Tarea] ${t.title}`,
          t.responsibleName,
          `Vence: ${t.dueDateISO}`,
          `${t.progressPct}%`,
          t.status,
        ]),
      ],
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 16;
  }

  // 7) KPIS, IMPACTO Y ESCENARIOS
  doc.addPage();
  y = 44;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('5. INDICADORES KPI, EVALUACIÓN DE IMPACTO Y ESCENARIOS', marginX, y);
  y += 12;

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    head: [['Indicador KPI', 'Fórmula', 'Base → Actual / Meta', 'Cumplim.', 'Fuente de Datos']],
    headStyles: { fillColor: [15, 23, 42], fontSize: 8 },
    styles: { fontSize: 8, cellPadding: 4 },
    body:
      kpis.length > 0
        ? kpis.map((k) => [
            k.name,
            k.formula,
            `${k.baseline} → ${k.currentValue} / ${k.target} ${k.unit}`,
            `${calculateKpiAttainmentPct(k)}%`,
            k.dataSource,
          ])
        : [['Sin KPIs definidos', '-', '-', '-', '-']],
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14;

  if (scenarios.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'grid',
      head: [['Escenario', 'Horizonte', 'Ingresos Proy.', 'Costos Proy.', 'Resultado Neto', 'Riesgo', 'Factib.']],
      headStyles: { fillColor: [109, 40, 217], fontSize: 8 },
      styles: { fontSize: 8, cellPadding: 4 },
      body: scenarios.map((s) => [
        s.name,
        s.horizon,
        `${workspace.currency} ${s.projectedRevenue.toLocaleString('es-AR')}`,
        `${workspace.currency} ${s.projectedCost.toLocaleString('es-AR')}`,
        `${workspace.currency} ${s.projectedNet.toLocaleString('es-AR')}`,
        `${s.riskScore}/100`,
        `${s.feasibilityScore}/100`,
      ]),
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14;
  }

  if (impacts.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'grid',
      head: [['Objetivo/Proyecto Evaluado', 'Resultado Observado', 'Score', 'Decisión', 'Fuente']],
      headStyles: { fillColor: [6, 95, 70], fontSize: 8 },
      styles: { fontSize: 8, cellPadding: 4 },
      body: impacts.map((im) => [
        im.targetTitle,
        im.observedOutcome,
        `${im.impactScore}/10`,
        im.decision,
        im.evidenceSource,
      ]),
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14;
  }

  // 8) CONCLUSIONES, RECOMENDACIONES IA Y AUDITORÍA
  doc.addPage();
  y = 44;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('6. CONCLUSIONES, RECOMENDACIONES Y AUDITORÍA', marginX, y);
  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const conclLines = doc.splitTextToSize(
    workspace.conclusions.trim() ||
      latestAiReport?.executiveReportDraft ||
      'Sin conclusiones generales redactadas todavía.',
    pageW - marginX * 2
  );
  doc.text(conclLines, marginX, y);
  y += Math.min(260, conclLines.length * 11) + 16;

  if (audits.length > 0 && y < pageH - 120) {
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'striped',
      head: [['Fecha', 'Usuario', 'Acción', 'Detalle', 'Autorizado Por']],
      headStyles: { fillColor: [30, 41, 59], fontSize: 8 },
      styles: { fontSize: 7.5, cellPadding: 3.5 },
      body: audits.slice(0, 15).map((a) => [
        a.createdAtISO.slice(0, 16).replace('T', ' '),
        a.actorName,
        a.action,
        a.details.slice(0, 110),
        a.authorizedBy,
      ]),
    });
  }

  const pageCount = doc.getNumberOfPages();
  for (let p = 2; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `SPORTPRO UNIVERSE · ${institutionName} · ${workspace.title}`,
      marginX,
      pageH - 18
    );
    doc.text(`Página ${p} de ${pageCount}`, pageW - marginX - 55, pageH - 18);
  }

  const safeSlug = workspace.scopeName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32);
  doc.save(`Informe_Estrategico_${safeSlug}.pdf`);
}

// ============================================================================
// WORD EXPORTER (.docx via docx package + embedded Charts & Crest)
// ============================================================================

export async function exportStrategicWord(payload: StrategicExportPayload): Promise<void> {
  const {
    institutionName,
    institutionInitials,
    institutionPrimaryColor,
    institutionLogoUrl,
    workspace,
    snapshot,
    toolItems,
    objectives,
    projects,
    tasks,
    kpis,
    impacts,
    scenarios,
    latestAiReport,
    audits,
  } = payload;

  const crest = await resolveCrestAsset(
    institutionLogoUrl,
    institutionInitials,
    institutionPrimaryColor
  );
  const porterChart = renderPorterChartPng(toolItems);
  const riskChart = renderRiskHeatmapPng(toolItems);
  const bgtChart = renderBudgetAndKpiChartPng(objectives, kpis, workspace.currency);

  const makeHeaderTable = (headers: string[], rows: string[][]): Table =>
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: headers.map(
            (h) =>
              new TableCell({
                shading: { fill: '8F081C', type: ShadingType.CLEAR },
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: h, bold: true, color: 'FFFFFF', size: 18 })],
                  }),
                ],
              })
          ),
        }),
        ...rows.map(
          (r) =>
            new TableRow({
              children: r.map(
                (cell) =>
                  new TableCell({
                    children: [new Paragraph({ children: [new TextRun({ text: cell || '-', size: 18 })] })],
                  })
              ),
            })
        ),
      ],
    });

  const children: Array<Paragraph | Table> = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new ImageRun({
          data: crest.bytes,
          transformation: { width: 88, height: 88 },
          type: 'png',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 160, after: 80 },
      children: [
        new TextRun({
          text: institutionName.toUpperCase(),
          bold: true,
          size: 32,
          color: '8F081C',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: `${workspace.title} · Horizonte ${workspace.horizon} (${workspace.periodLabel})`,
          bold: true,
          size: 24,
        }),
      ],
    }),
    makeHeaderTable(
      ['Campo Institucional', 'Valor'],
      [
        ['Ámbito / Alcance', `${workspace.scopeType} · ${workspace.scopeName}`],
        ['Tipo Organizacional', workspace.orgType],
        ['Estado / Aprobación', `${workspace.status}${workspace.approvedByName ? ` · Aprobado por ${workspace.approvedByName}` : ''}`],
        ['Presupuesto Aprobado', `${workspace.currency} ${workspace.budgetTotalApproved.toLocaleString('es-AR')}`],
        ['Datos Verificados SportPro', `${snapshot.branchesCount} sedes · ${snapshot.totalOperationalItems} registros operativos · ${snapshot.openNotificationsCount} alertas`],
      ]
    ),
    new Paragraph({ text: 'Índice del Documento', heading: HeadingLevel.HEADING_1, spacing: { before: 280, after: 120 } }),
    new Paragraph({ text: '1. Diagnóstico Institucional y Datos SportPro', bullet: { level: 0 } }),
    new Paragraph({ text: '2. Matrices Estratégicas (12 Herramientas)', bullet: { level: 0 } }),
    new Paragraph({ text: '3. Gráficos Analíticos (Porter, Riesgos 5×5, Presupuesto/KPIs)', bullet: { level: 0 } }),
    new Paragraph({ text: '4. Plan Estratégico, Objetivos, Proyectos, Tareas y Presupuestos', bullet: { level: 0 } }),
    new Paragraph({ text: '5. Indicadores KPI, Impacto y Comparativa de Escenarios', bullet: { level: 0 } }),
    new Paragraph({ text: '6. Conclusiones, Recomendaciones IA y Auditoría', bullet: { level: 0 } }),

    new Paragraph({ text: '1. Diagnóstico Institucional', heading: HeadingLevel.HEADING_1, spacing: { before: 280, after: 120 } }),
    new Paragraph({
      text:
        workspace.executiveSummary.trim() ||
        `Análisis integral sobre ${institutionName} con base en ${snapshot.totalOperationalItems} registros operativos activos.`,
    }),

    new Paragraph({ text: '2. Herramientas y Matrices Estratégicas', heading: HeadingLevel.HEADING_1, spacing: { before: 280, after: 120 } }),
  ];

  for (const meta of STRATEGIC_TOOLS_CATALOG) {
    const items = toolItems.filter((i) => i.toolId === meta.id);
    children.push(
      new Paragraph({
        text: `${meta.shortName} — ${meta.title} (${items.length})`,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 80 },
      })
    );
    const concl = workspace.toolSummaries[meta.id]?.conclusion?.trim();
    if (concl) {
      children.push(new Paragraph({ children: [new TextRun({ text: `Conclusión: ${concl}`, italics: true })] }));
    }
    if (items.length > 0) {
      children.push(
        makeHeaderTable(
          ['Dimensión', 'Elemento', 'Evidencia / Fuente', 'Confianza', 'Prioridad'],
          items.map((it) => [it.dimension, it.title, it.evidenceSource || '-', it.confidence, it.priority])
        )
      );
    }
  }

  children.push(
    new Paragraph({ text: '3. Gráficos Analíticos', heading: HeadingLevel.HEADING_1, spacing: { before: 280, after: 120 } }),
    new Paragraph({
      children: [
        new ImageRun({ data: porterChart.bytes, transformation: { width: 560, height: 228 }, type: 'png' }),
      ],
    }),
    new Paragraph({
      spacing: { before: 140 },
      children: [
        new ImageRun({ data: riskChart.bytes, transformation: { width: 560, height: 243 }, type: 'png' }),
      ],
    }),
    new Paragraph({
      spacing: { before: 140 },
      children: [
        new ImageRun({ data: bgtChart.bytes, transformation: { width: 560, height: 228 }, type: 'png' }),
      ],
    }),
    new Paragraph({ text: '4. Plan Estratégico, Proyectos y Tareas', heading: HeadingLevel.HEADING_1, spacing: { before: 280, after: 120 } }),
    makeHeaderTable(
      ['Objetivo', 'Perspectiva', 'Avance %', 'Asignado', 'Ejecutado', 'Estado'],
      objectives.length > 0
        ? objectives.map((o) => [
            o.title,
            o.perspective,
            `${calculateObjectiveProgressPct(o)}%`,
            `${workspace.currency} ${o.budgetAllocated}`,
            `${workspace.currency} ${o.budgetExecuted}`,
            `${o.status} (${o.approvalStatus})`,
          ])
        : [['Sin objetivos', '-', '-', '-', '-', '-']]
    )
  );

  if (projects.length > 0 || tasks.length > 0) {
    children.push(
      new Paragraph({ text: 'Proyectos y Tareas', heading: HeadingLevel.HEADING_2, spacing: { before: 180, after: 80 } }),
      makeHeaderTable(
        ['Tipo / Título', 'Responsable', 'Fechas', 'Avance', 'Estado'],
        [
          ...projects.map((p) => ['Proyecto: ' + p.title, p.responsibleName, `${p.startDateISO} → ${p.endDateISO}`, `${p.progressPct}%`, p.status]),
          ...tasks.map((t) => ['Tarea: ' + t.title, t.responsibleName, t.dueDateISO, `${t.progressPct}%`, t.status]),
        ]
      )
    );
  }

  children.push(
    new Paragraph({ text: '5. KPIs, Impacto y Escenarios', heading: HeadingLevel.HEADING_1, spacing: { before: 280, after: 120 } }),
    makeHeaderTable(
      ['KPI', 'Fórmula', 'Base / Actual / Meta', 'Cumplimiento', 'Fuente'],
      kpis.length > 0
        ? kpis.map((k) => [
            k.name,
            k.formula,
            `${k.baseline} / ${k.currentValue} / ${k.target} ${k.unit}`,
            `${calculateKpiAttainmentPct(k)}%`,
            k.dataSource,
          ])
        : [['Sin KPIs', '-', '-', '-', '-']]
    )
  );

  if (scenarios.length > 0) {
    children.push(
      new Paragraph({ text: 'Comparativa de Escenarios', heading: HeadingLevel.HEADING_2, spacing: { before: 160, after: 80 } }),
      makeHeaderTable(
        ['Escenario', 'Ingresos', 'Costos', 'Neto', 'Riesgo / Factib.'],
        scenarios.map((s) => [
          s.name,
          `${workspace.currency} ${s.projectedRevenue}`,
          `${workspace.currency} ${s.projectedCost}`,
          `${workspace.currency} ${s.projectedNet}`,
          `${s.riskScore}/100 · ${s.feasibilityScore}/100`,
        ])
      )
    );
  }

  if (impacts.length > 0) {
    children.push(
      new Paragraph({ text: 'Evaluaciones de Impacto', heading: HeadingLevel.HEADING_2, spacing: { before: 160, after: 80 } }),
      makeHeaderTable(
        ['Objetivo/Proyecto', 'Resultado Observado', 'Puntaje', 'Decisión'],
        impacts.map((im) => [im.targetTitle, im.observedOutcome, `${im.impactScore}/10`, im.decision])
      )
    );
  }

  children.push(
    new Paragraph({ text: '6. Conclusiones, Recomendaciones IA y Auditoría', heading: HeadingLevel.HEADING_1, spacing: { before: 280, after: 120 } }),
    new Paragraph({
      text:
        workspace.conclusions.trim() ||
        latestAiReport?.executiveReportDraft ||
        'Sin conclusiones redactadas.',
    }),
    new Paragraph({ text: 'Registro de Auditoría Estratégica', heading: HeadingLevel.HEADING_2, spacing: { before: 200, after: 80 } }),
    makeHeaderTable(
      ['Fecha', 'Actor', 'Acción', 'Detalle', 'Autorizado Por'],
      audits.length > 0
        ? audits.slice(0, 20).map((a) => [a.createdAtISO.slice(0, 16), a.actorName, a.action, a.details, a.authorizedBy])
        : [['Sin movimientos', '-', '-', '-', '-']]
    )
  );

  const wordDoc = new Document({
    sections: [{ children }],
  });
  const blob = await Packer.toBlob(wordDoc);
  const safeSlug = workspace.scopeName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32);
  triggerBlobDownload(blob, `Plan_Estrategico_${safeSlug}.docx`);
}

// ============================================================================
// EXCEL WORKBOOK EXPORTER (.xlsx via ExcelJS with live SUM/variance formulas)
// ============================================================================

export async function exportStrategicExcel(payload: StrategicExportPayload): Promise<void> {
  const {
    institutionName,
    workspace,
    snapshot,
    toolItems,
    objectives,
    projects,
    tasks,
    kpis,
    impacts,
    scenarios,
    latestAiReport,
    audits,
  } = payload;

  const wb = new ExcelJS.Workbook();
  wb.creator = 'SportPro Centro Estratégico';
  wb.created = new Date();

  const headerFill: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF8F081C' },
  };
  const headerFont: Partial<ExcelJS.Font> = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };

  const styleHeader = (row: ExcelJS.Row) => {
    row.eachCell((cell) => {
      cell.fill = headerFill;
      cell.font = headerFont;
    });
  };

  // Sheet 1: Portada & Diagnóstico
  const cover = wb.addWorksheet('Portada y Diagnóstico');
  cover.columns = [{ width: 32 }, { width: 64 }, { width: 34 }];
  cover.addRow(['CENTRO DE INTELIGENCIA Y PLANIFICACIÓN ESTRATÉGICA — SPORTPRO']);
  cover.getRow(1).font = { bold: true, size: 14, color: { argb: 'FFC83246' } };
  cover.addRow(['Institución', institutionName, snapshot.rubro]);
  cover.addRow(['Espacio Estratégico', workspace.title, `${workspace.scopeType}: ${workspace.scopeName}`]);
  cover.addRow(['Horizonte / Período', `${workspace.horizon} (${workspace.periodLabel})`, `Estado: ${workspace.status}`]);
  cover.addRow(['Registros SportPro', snapshot.totalOperationalItems, `${snapshot.openNotificationsCount} alertas abiertas`]);
  cover.addRow(['Resumen Ejecutivo', workspace.executiveSummary || '-', '']);
  cover.addRow(['Conclusiones Generales', workspace.conclusions || '-', '']);
  if (latestAiReport) {
    cover.addRow(['Último Análisis IA / Audit', latestAiReport.title, latestAiReport.engineUsed]);
  }

  // Sheet 2: Matrices (12 Herramientas)
  const matSheet = wb.addWorksheet('12 Matrices Estratégicas');
  matSheet.columns = [
    { header: 'Herramienta', width: 18 },
    { header: 'Dimensión', width: 26 },
    { header: 'Factor / Elemento', width: 34 },
    { header: 'Descripción', width: 42 },
    { header: 'Evidencia / Fuente', width: 32 },
    { header: 'Confianza', width: 14 },
    { header: 'Prioridad', width: 12 },
    { header: 'Indicador / Clasificación', width: 24 },
  ];
  styleHeader(matSheet.getRow(1));
  toolItems.forEach((it) => {
    const meta = STRATEGIC_TOOLS_CATALOG.find((t) => t.id === it.toolId);
    let extra = '';
    if (it.toolId === 'vrio') extra = classifyVrioItem(it).tier;
    if (it.toolId === 'bcg') extra = classifyBcgQuadrant(it.powerOrShareScore, it.growthRatePct);
    if (it.toolId === 'riesgos') {
      const rm = calculateRiskMetrics(it.urgencyOrProbScore, it.impactScore);
      extra = `${rm.severity} (${rm.score}/25)`;
    }
    if (it.toolId === 'porter') extra = `Intensidad ${it.impactScore ?? 3}/5`;
    matSheet.addRow([
      meta?.shortName || it.toolId,
      it.dimension,
      it.title,
      it.description,
      it.evidenceSource,
      it.confidence,
      it.priority,
      extra,
    ]);
  });

  // Sheet 3: Objetivos & Presupuesto (with live Excel SUM & Variance formulas)
  const objSheet = wb.addWorksheet('Objetivos y Presupuesto');
  objSheet.columns = [
    { header: 'Objetivo', width: 34 },
    { header: 'Perspectiva BSC', width: 24 },
    { header: 'Responsable', width: 22 },
    { header: 'Avance %', width: 12 },
    { header: `Asignado (${workspace.currency})`, width: 18 },
    { header: `Ejecutado (${workspace.currency})`, width: 18 },
    { header: 'Disponible / Desvío', width: 18 },
    { header: 'Fin Ejecución', width: 14 },
    { header: 'Estado', width: 18 },
  ];
  styleHeader(objSheet.getRow(1));
  objectives.forEach((o, idx) => {
    const rowNum = idx + 2;
    objSheet.addRow([
      o.title,
      o.perspective,
      o.responsibleName,
      calculateObjectiveProgressPct(o),
      o.budgetAllocated,
      o.budgetExecuted,
      { formula: `E${rowNum}-F${rowNum}` },
      o.endDateISO,
      `${o.status} (${o.approvalStatus})`,
    ]);
  });
  if (objectives.length > 0) {
    const lastDataRow = objectives.length + 1;
    const totalRow = objSheet.addRow([
      'TOTAL PLAN ESTRATÉGICO',
      '',
      '',
      { formula: `AVERAGE(D2:D${lastDataRow})` },
      { formula: `SUM(E2:E${lastDataRow})` },
      { formula: `SUM(F2:F${lastDataRow})` },
      { formula: `SUM(G2:G${lastDataRow})` },
      '',
      '',
    ]);
    totalRow.font = { bold: true };
  }

  // Sheet 4: Proyectos y Tareas
  const projSheet = wb.addWorksheet('Proyectos y Tareas');
  projSheet.columns = [
    { header: 'Tipo', width: 12 },
    { header: 'Título', width: 36 },
    { header: 'Responsable', width: 22 },
    { header: 'Inicio / Vencimiento', width: 22 },
    { header: 'Avance %', width: 12 },
    { header: 'Presupuesto', width: 16 },
    { header: 'Estado', width: 16 },
  ];
  styleHeader(projSheet.getRow(1));
  projects.forEach((p) =>
    projSheet.addRow([
      'Proyecto',
      p.title,
      p.responsibleName,
      `${p.startDateISO} → ${p.endDateISO}`,
      p.progressPct,
      p.budgetAllocated,
      p.status,
    ])
  );
  tasks.forEach((t) =>
    projSheet.addRow(['Tarea', t.title, t.responsibleName, t.dueDateISO, t.progressPct, 0, t.status])
  );

  // Sheet 5: KPIs, Escenarios e Impacto
  const kpiSheet = wb.addWorksheet('KPIs Escenarios Impacto');
  kpiSheet.columns = [
    { header: 'KPI', width: 30 },
    { header: 'Fórmula', width: 28 },
    { header: 'Base', width: 12 },
    { header: 'Actual', width: 12 },
    { header: 'Meta', width: 12 },
    { header: 'Unidad', width: 12 },
    { header: 'Cumplimiento %', width: 16 },
    { header: 'Fuente', width: 28 },
  ];
  styleHeader(kpiSheet.getRow(1));
  kpis.forEach((k) =>
    kpiSheet.addRow([
      k.name,
      k.formula,
      k.baseline,
      k.currentValue,
      k.target,
      k.unit,
      calculateKpiAttainmentPct(k),
      k.dataSource,
    ])
  );
  if (scenarios.length > 0) {
    kpiSheet.addRow([]);
    const scHdr = kpiSheet.addRow(['Escenario', 'Horizonte', 'Ingresos Proy.', 'Costos Proy.', 'Neto Proy.', 'Riesgo /100', 'Factib. /100', 'Supuestos']);
    styleHeader(scHdr);
    scenarios.forEach((s) =>
      kpiSheet.addRow([
        s.name,
        s.horizon,
        s.projectedRevenue,
        s.projectedCost,
        s.projectedNet,
        s.riskScore,
        s.feasibilityScore,
        s.assumptionsNote,
      ])
    );
  }
  if (impacts.length > 0) {
    kpiSheet.addRow([]);
    const imHdr = kpiSheet.addRow(['Evaluación Impacto', 'Esperado', 'Observado', 'Score /10', 'Decisión', 'Fuente', 'Aprendizajes', '']);
    styleHeader(imHdr);
    impacts.forEach((im) =>
      kpiSheet.addRow([
        im.targetTitle,
        im.expectedImpact,
        im.observedOutcome,
        im.impactScore,
        im.decision,
        im.evidenceSource,
        im.lessonsLearned,
        '',
      ])
    );
  }

  // Sheet 6: Auditoría
  const audSheet = wb.addWorksheet('Auditoría Estratégica');
  audSheet.columns = [
    { header: 'Fecha', width: 22 },
    { header: 'Actor', width: 24 },
    { header: 'Rol', width: 20 },
    { header: 'Acción', width: 26 },
    { header: 'Detalle', width: 48 },
    { header: 'Autorizado Por', width: 24 },
  ];
  styleHeader(audSheet.getRow(1));
  audits.forEach((a) =>
    audSheet.addRow([a.createdAtISO, a.actorName, a.actorRole, a.action, a.details, a.authorizedBy])
  );

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const safeSlug = workspace.scopeName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32);
  triggerBlobDownload(blob, `Centro_Estrategico_${safeSlug}.xlsx`);
}
