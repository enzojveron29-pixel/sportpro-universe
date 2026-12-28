import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  ImageRun,
} from 'docx';
import ExcelJS from 'exceljs';
import {
  MacrocyclePlan,
  MicrocycleWeek,
  PlannedSession,
  TrainingPlan,
  normalizeSessionBlocksAndSlots,
} from './planningUtils';
import { PlanningMediaAsset } from './planningMedia';
import crestEmblemImg from '../assets/images/sportpro_crest_emblem_1796738274937.jpg';

export interface PlanningExportOptions {
  scope: 'full_plan' | 'microcycle' | 'session';
  orientation: 'portrait' | 'landscape';
  includeCrestAndInstitution: boolean;
  includePlanMetadata: boolean;
  includeObjectives: boolean;
  includeWeeklyCalendar: boolean;
  includeSessionExercises: boolean;
  includeLoadsAndRest: boolean;
  includeTechnicalCues: boolean;
  includeMediaReferences: boolean;
  includeObservations: boolean;
  includeSignatureBlock: boolean;
}

export interface PlanningExportPayload {
  institutionName: string;
  institutionInitials: string;
  institutionPrimaryColor: string;
  institutionLogoUrl?: string;
  plan?: TrainingPlan | null;
  macro?: MacrocyclePlan | null;
  micro?: MicrocycleWeek | null;
  sessions: PlannedSession[];
  mediaAssets: PlanningMediaAsset[];
  options: PlanningExportOptions;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function resolveCrestPng(
  logoUrl: string | undefined,
  initials: string,
  primaryColor: string
): Promise<{ dataUrl: string; bytes: Uint8Array }> {
  const candidates = [
    logoUrl,
    crestEmblemImg,
  ].filter(Boolean) as string[];

  for (const src of candidates) {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image load error'));
        el.src = src;
      });
      const canvas = document.createElement('canvas');
      canvas.width = 120;
      canvas.height = 120;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 120, 120);
        ctx.drawImage(img, 0, 0, 120, 120);
        const dataUrl = canvas.toDataURL('image/png');
        const bin = atob(dataUrl.split(',')[1]);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return { dataUrl, bytes };
      }
    } catch {
      // fallback to canvas shield
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = 120;
  canvas.height = 120;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 120, 120);
  ctx.fillStyle = primaryColor || '#C83246';
  ctx.beginPath();
  ctx.moveTo(60, 8);
  ctx.lineTo(108, 24);
  ctx.lineTo(102, 74);
  ctx.quadraticCurveTo(60, 112, 60, 112);
  ctx.quadraticCurveTo(18, 74, 18, 74);
  ctx.lineTo(12, 24);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((initials || 'SP').slice(0, 3).toUpperCase(), 60, 62);

  const dataUrl = canvas.toDataURL('image/png');
  const bin = atob(dataUrl.split(',')[1]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { dataUrl, bytes };
}

function getHeaderTitle(payload: PlanningExportPayload): string {
  if (payload.options.scope === 'session' && payload.sessions[0]) {
    return payload.sessions[0].title;
  }
  if (payload.options.scope === 'microcycle' && payload.micro) {
    return `${payload.micro.code} · ${payload.micro.name}`;
  }
  return payload.plan?.name || payload.macro?.title || 'Planificación Deportiva';
}

export async function exportPlanningPDF(payload: PlanningExportPayload): Promise<void> {
  const { institutionName, institutionInitials, institutionPrimaryColor, institutionLogoUrl, plan, macro, sessions, mediaAssets, options } = payload;
  const doc = new jsPDF({
    orientation: options.orientation,
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 36;
  let cursorY = 34;

  if (options.includeCrestAndInstitution) {
    const crest = await resolveCrestPng(institutionLogoUrl, institutionInitials, institutionPrimaryColor);
    doc.setFillColor(16, 18, 24);
    doc.roundedRect(marginX, cursorY, pageWidth - marginX * 2, 62, 6, 6, 'F');
    doc.addImage(crest.dataUrl, 'PNG', marginX + 10, cursorY + 8, 46, 46);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15);
    doc.setFont('helvetica', 'bold');
    doc.text(institutionName.toUpperCase(), marginX + 68, cursorY + 25);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(210, 214, 224);
    doc.text(getHeaderTitle(payload), marginX + 68, cursorY + 44);
    cursorY += 76;
  } else {
    doc.setFontSize(15);
    doc.setFont('helvetica', 'bold');
    doc.text(getHeaderTitle(payload), marginX, cursorY + 14);
    cursorY += 28;
  }

  if (options.includePlanMetadata && (plan || macro)) {
    const metaRows = [
      ['Deporte / Disciplina', plan?.sport || macro?.disciplineName || 'Multi-deporte', 'Categoría / Grupo', `${plan?.categoryName || macro?.categoryName || '-'} · ${plan?.groupName || 'Principal'}`],
      ['DT / Entrenador', plan?.headCoach || macro?.headCoach || '-', 'Preparador Físico', plan?.fitnessCoach || macro?.fitnessCoach || '-'],
      ['Vigencia', `${plan?.startDateISO || macro?.startDateISO || '-'} al ${plan?.endDateISO || macro?.endDateISO || '-'}`, 'Nivel / Estado', `${plan?.level || '-'} · ${plan?.status || macro?.status || '-'}`],
    ];
    autoTable(doc, {
      startY: cursorY,
      margin: { left: marginX, right: marginX },
      body: metaRows,
      theme: 'grid',
      styles: { fontSize: 8.5, cellPadding: 5, textColor: [24, 28, 36] },
      columnStyles: {
        0: { fontStyle: 'bold', fillColor: [241, 245, 249], cellWidth: 105 },
        2: { fontStyle: 'bold', fillColor: [241, 245, 249], cellWidth: 105 },
      },
    });
    cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14;
  }

  if (options.includeObjectives && (plan || sessions.length > 0)) {
    const objText = plan?.generalObjective || sessions[0]?.objective || 'Desarrollo integral del rendimiento.';
    const tags = plan?.objectiveTags?.join(' · ') || sessions[0]?.secondaryObjectives?.join(' · ') || '';
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(180, 24, 48);
    doc.text('OBJETIVOS DE ENTRENAMIENTO', marginX, cursorY);
    cursorY += 13;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(30, 35, 45);
    const wrapped = doc.splitTextToSize(`${objText}${tags ? `\nEnfoques: ${tags}` : ''}`, pageWidth - marginX * 2);
    doc.text(wrapped, marginX, cursorY);
    cursorY += wrapped.length * 11 + 10;
  }

  if (options.includeWeeklyCalendar && sessions.length > 0) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(180, 24, 48);
    doc.text('RESUMEN & CALENDARIO DE SESIONES', marginX, cursorY);
    cursorY += 8;

    autoTable(doc, {
      startY: cursorY,
      margin: { left: marginX, right: marginX },
      head: [['Fecha / Día', 'MD', 'Sesión', 'Horario / Sede', 'Duración', 'RPE / Carga']],
      body: sessions.map((s) => [
        `${s.dateISO} (${s.dayLabel})`,
        s.mdTag,
        s.title,
        `${s.timeRange} · ${s.venue}`,
        `${s.durationMin} min`,
        `RPE ${s.targetRpe} (${s.loadAu} AU)`,
      ]),
      theme: 'striped',
      headStyles: { fillColor: [25, 28, 36], textColor: [255, 255, 255], fontSize: 8.5 },
      styles: { fontSize: 8, cellPadding: 4.5 },
    });
    cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14;
  }

  if (options.includeSessionExercises) {
    for (const s of sessions) {
      if (cursorY > pageHeight - 130) {
        doc.addPage();
        cursorY = 36;
      }
      doc.setFontSize(10.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(18, 22, 30);
      doc.text(`${s.dateISO} · ${s.title} (${s.durationMin} min)`, marginX, cursorY);
      cursorY += 12;

      const norm = normalizeSessionBlocksAndSlots(s);
      const rows: string[][] = [];
      for (const blk of norm.blocks) {
        const blkSlots = norm.exercises.filter((e) => e.blockId === blk.id);
        if (blkSlots.length === 0) continue;
        for (const slot of blkSlots) {
          const loadStr = options.includeLoadsAndRest
            ? [
                slot.sets ? `${slot.sets} ser.` : '',
                slot.reps || slot.setsReps || '',
                slot.loadKg ? `${slot.loadKg} kg` : '',
                slot.loadPct ? `${slot.loadPct}%` : '',
                slot.rir !== undefined ? `RIR ${slot.rir}` : '',
                slot.restBetweenSetsSec ? `Pausa ${slot.restBetweenSetsSec}s` : '',
              ]
                .filter(Boolean)
                .join(' · ')
            : `${slot.durationMin} min`;
          const cueStr = options.includeTechnicalCues
            ? slot.technicalCues || slot.notes || '-'
            : slot.specificObjective || '-';
          rows.push([blk.name, slot.exerciseName, loadStr || '-', `${slot.intensityRpe}/10`, cueStr]);
        }
      }

      if (rows.length > 0) {
        autoTable(doc, {
          startY: cursorY,
          margin: { left: marginX, right: marginX },
          head: [['Bloque', 'Ejercicio', options.includeLoadsAndRest ? 'Prescripción / Carga / Pausas' : 'Duración', 'RPE', options.includeTechnicalCues ? 'Indicaciones Técnicas' : 'Objetivo']],
          body: rows,
          theme: 'grid',
          headStyles: { fillColor: [255, 41, 75], textColor: [255, 255, 255], fontSize: 8 },
          styles: { fontSize: 7.8, cellPadding: 4 },
        });
        cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;
      }
    }
  }

  if (options.includeMediaReferences && mediaAssets.length > 0) {
    if (cursorY > pageHeight - 100) {
      doc.addPage();
      cursorY = 36;
    }
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(180, 24, 48);
    doc.text('RECURSOS MULTIMEDIA VINCULADOS', marginX, cursorY);
    cursorY += 8;
    autoTable(doc, {
      startY: cursorY,
      margin: { left: marginX, right: marginX },
      head: [['Título', 'Tipo', 'Archivo', 'Etiquetas']],
      body: mediaAssets.slice(0, 25).map((m) => [
        m.title,
        m.mediaType.toUpperCase(),
        m.fileName,
        m.tags.join(', ') || '-',
      ]),
      theme: 'striped',
      headStyles: { fillColor: [30, 41, 59], fontSize: 8 },
      styles: { fontSize: 7.8, cellPadding: 4 },
    });
    cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14;
  }

  if (options.includeObservations && (plan?.observations || sessions.some((s) => s.coachNotes))) {
    if (cursorY > pageHeight - 90) {
      doc.addPage();
      cursorY = 36;
    }
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(18, 22, 30);
    doc.text('OBSERVACIONES GENERALES', marginX, cursorY);
    cursorY += 12;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const notesText = plan?.observations || sessions.map((s) => `${s.title}: ${s.coachNotes}`).join('\n');
    const wrappedNotes = doc.splitTextToSize(notesText, pageWidth - marginX * 2);
    doc.text(wrappedNotes, marginX, cursorY);
    cursorY += wrappedNotes.length * 10 + 18;
  }

  if (options.includeSignatureBlock) {
    if (cursorY > pageHeight - 70) {
      doc.addPage();
      cursorY = 40;
    }
    doc.setDrawColor(148, 163, 184);
    doc.line(marginX, cursorY + 26, marginX + 180, cursorY + 26);
    doc.line(pageWidth - marginX - 180, cursorY + 26, pageWidth - marginX, cursorY + 26);
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(`Entrenador: ${plan?.headCoach || macro?.headCoach || 'Firma Responsable'}`, marginX, cursorY + 38);
    doc.text(`Preparador Físico: ${plan?.fitnessCoach || macro?.fitnessCoach || 'Firma PF'}`, pageWidth - marginX - 180, cursorY + 38);
  }

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFontSize(7.5);
    doc.setTextColor(120, 126, 140);
    doc.text(`${institutionName} · SportPro Planificación · Página ${p} de ${totalPages}`, marginX, pageHeight - 16);
  }

  doc.save(`sportpro_planificacion_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export async function exportPlanningDOCX(payload: PlanningExportPayload): Promise<void> {
  const { institutionName, institutionInitials, institutionPrimaryColor, institutionLogoUrl, plan, macro, sessions, mediaAssets, options } = payload;
  const crest = await resolveCrestPng(institutionLogoUrl, institutionInitials, institutionPrimaryColor);
  const children: Array<Paragraph | Table> = [];

  if (options.includeCrestAndInstitution) {
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 14, type: WidthType.PERCENTAGE },
                shading: { type: ShadingType.CLEAR, fill: '11141B', color: 'auto' },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new ImageRun({ data: crest.bytes, transformation: { width: 44, height: 44 }, type: 'png' })],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 86, type: WidthType.PERCENTAGE },
                shading: { type: ShadingType.CLEAR, fill: '11141B', color: 'auto' },
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: institutionName.toUpperCase(), bold: true, color: 'FFFFFF', size: 26 })],
                  }),
                  new Paragraph({
                    children: [new TextRun({ text: getHeaderTitle(payload), color: 'E2E8F0', size: 20 })],
                  }),
                ],
              }),
            ],
          }),
        ],
      })
    );
  } else {
    children.push(
      new Paragraph({
        spacing: { after: 180 },
        children: [new TextRun({ text: getHeaderTitle(payload), bold: true, size: 28 })],
      })
    );
  }

  if (options.includePlanMetadata && (plan || macro)) {
    children.push(new Paragraph({ text: '', spacing: { before: 120 } }));
    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: `Deporte: `, bold: true }),
          new TextRun(`${plan?.sport || macro?.disciplineName || '-'}   |   `),
          new TextRun({ text: `Categoría: `, bold: true }),
          new TextRun(`${plan?.categoryName || macro?.categoryName || '-'}   |   `),
          new TextRun({ text: `Vigencia: `, bold: true }),
          new TextRun(`${plan?.startDateISO || macro?.startDateISO || '-'} → ${plan?.endDateISO || macro?.endDateISO || '-'}`),
        ],
      })
    );
  }

  if (options.includeObjectives && plan) {
    children.push(
      new Paragraph({
        spacing: { before: 180, after: 80 },
        children: [new TextRun({ text: 'OBJETIVOS DEL PLAN', bold: true, color: 'C81E3A', size: 22 })],
      }),
      new Paragraph({ text: plan.generalObjective }),
      new Paragraph({
        spacing: { after: 120 },
        children: [new TextRun({ text: `Enfoques: ${plan.objectiveTags.join(' · ')}`, italics: true })],
      })
    );
  }

  if (options.includeSessionExercises) {
    for (const s of sessions) {
      children.push(
        new Paragraph({
          spacing: { before: 220, after: 80 },
          children: [new TextRun({ text: `${s.dateISO} (${s.dayLabel}) · ${s.title}`, bold: true, size: 22 })],
        })
      );
      const norm = normalizeSessionBlocksAndSlots(s);
      const tableRows: TableRow[] = [
        new TableRow({
          children: ['Bloque', 'Ejercicio', 'Prescripción / Carga', 'RPE', 'Indicaciones'].map(
            (h) =>
              new TableCell({
                shading: { type: ShadingType.CLEAR, fill: 'FF294B', color: 'auto' },
                children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, color: 'FFFFFF', size: 18 })] })],
              })
          ),
        }),
      ];

      for (const blk of norm.blocks) {
        const blkSlots = norm.exercises.filter((e) => e.blockId === blk.id);
        for (const slot of blkSlots) {
          const loadStr = `${slot.sets || 3}x${slot.reps || slot.setsReps}${slot.loadKg ? ` · ${slot.loadKg} kg` : ''}${slot.restBetweenSetsSec ? ` · Pausa ${slot.restBetweenSetsSec}s` : ''}`;
          tableRows.push(
            new TableRow({
              children: [
                blk.name,
                slot.exerciseName,
                options.includeLoadsAndRest ? loadStr : `${slot.durationMin} min`,
                `${slot.intensityRpe}/10`,
                options.includeTechnicalCues ? slot.technicalCues || slot.notes || '-' : slot.specificObjective || '-',
              ].map(
                (val) =>
                  new TableCell({
                    borders: {
                      top: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
                      bottom: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
                      left: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
                      right: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
                    },
                    children: [new Paragraph({ children: [new TextRun({ text: val, size: 17 })] })],
                  })
              ),
            })
          );
        }
      }
      if (tableRows.length > 1) {
        children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: tableRows }));
      }
    }
  }

  if (options.includeMediaReferences && mediaAssets.length > 0) {
    children.push(
      new Paragraph({
        spacing: { before: 220, after: 80 },
        children: [new TextRun({ text: 'MULTIMEDIA ADJUNTA', bold: true, size: 22 })],
      })
    );
    mediaAssets.slice(0, 20).forEach((m) => {
      children.push(new Paragraph({ text: `• [${m.mediaType.toUpperCase()}] ${m.title} (${m.fileName})` }));
    });
  }

  if (options.includeSignatureBlock) {
    children.push(
      new Paragraph({
        spacing: { before: 320 },
        children: [
          new TextRun({
            text: `_______________________________          _______________________________\nEntrenador: ${plan?.headCoach || macro?.headCoach || 'DT'}                    Preparador Físico: ${plan?.fitnessCoach || macro?.fitnessCoach || 'PF'}`,
            size: 18,
          }),
        ],
      })
    );
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              orientation:
                options.orientation === 'landscape'
                  ? PageOrientation.LANDSCAPE
                  : PageOrientation.PORTRAIT,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, `sportpro_planificacion_${new Date().toISOString().slice(0, 10)}.docx`);
}

export async function exportPlanningXLSX(payload: PlanningExportPayload): Promise<void> {
  const { institutionName, plan, macro, sessions, mediaAssets, options } = payload;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'SportPro Universe';

  const summarySheet = wb.addWorksheet('Planificacion');
  summarySheet.addRow([institutionName.toUpperCase(), getHeaderTitle(payload)]);
  summarySheet.getRow(1).font = { bold: true, size: 13 };

  if (options.includePlanMetadata && (plan || macro)) {
    summarySheet.addRow(['Deporte', plan?.sport || macro?.disciplineName || '-', 'Categoría', plan?.categoryName || macro?.categoryName || '-']);
    summarySheet.addRow(['DT', plan?.headCoach || macro?.headCoach || '-', 'PF', plan?.fitnessCoach || macro?.fitnessCoach || '-']);
    summarySheet.addRow(['Objetivo', plan?.generalObjective || macro?.primaryObjective || '-']);
    summarySheet.addRow([]);
  }

  const sesHeader = summarySheet.addRow([
    'Fecha',
    'Día',
    'MD',
    'Sesión',
    'Horario',
    'Lugar',
    'Duración (min)',
    'RPE',
    'Carga (AU)',
    'Estado',
  ]);
  sesHeader.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF141820' } };
  });

  sessions.forEach((s) => {
    summarySheet.addRow([
      s.dateISO,
      s.dayLabel,
      s.mdTag,
      s.title,
      s.timeRange,
      s.venue,
      s.durationMin,
      s.targetRpe,
      s.loadAu,
      s.status,
    ]);
  });

  if (options.includeSessionExercises) {
    const exSheet = wb.addWorksheet('Ejercicios_Bloques');
    const exHead = exSheet.addRow([
      'Fecha',
      'Sesión',
      'Bloque',
      'Ejercicio',
      'Series',
      'Reps / Tiempo',
      'Carga (kg)',
      'Pausa (s)',
      'RPE',
      'Indicaciones Técnicas',
    ]);
    exHead.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFF294B' } };
    });

    sessions.forEach((s) => {
      const norm = normalizeSessionBlocksAndSlots(s);
      norm.blocks.forEach((blk) => {
        norm.exercises
          .filter((e) => e.blockId === blk.id)
          .forEach((slot) => {
            exSheet.addRow([
              s.dateISO,
              s.title,
              blk.name,
              slot.exerciseName,
              slot.sets || 3,
              slot.reps || slot.setsReps,
              slot.loadKg || '',
              slot.restBetweenSetsSec || '',
              slot.intensityRpe,
              slot.technicalCues || slot.notes,
            ]);
          });
      });
    });
    exSheet.columns.forEach((col) => {
      col.width = 20;
    });
  }

  if (options.includeMediaReferences && mediaAssets.length > 0) {
    const medSheet = wb.addWorksheet('Multimedia');
    medSheet.addRow(['Título', 'Tipo', 'Archivo', 'Etiquetas', 'URL']);
    mediaAssets.forEach((m) => {
      medSheet.addRow([m.title, m.mediaType, m.fileName, m.tags.join(', '), m.downloadUrl]);
    });
  }

  summarySheet.columns.forEach((col) => {
    col.width = 20;
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, `sportpro_planificacion_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
