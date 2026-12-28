import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import ExcelJS from 'exceljs';
import { PlanningMediaAsset } from './planningMedia';
import {
  DailyWorkoutLab,
  computePlannedVsActualSummary,
} from './trainingLabUtils';
import crestEmblemImg from '../assets/images/sportpro_crest_emblem_1796738274937.jpg';

export interface WorkoutExportOptions {
  orientation: 'portrait' | 'landscape';
  includeCrestAndInstitution: boolean;
  includeMetadata: boolean;
  includeObjectives: boolean;
  includeBlocksAndExercises: boolean;
  includeLoadsAndCues: boolean;
  includeMaterials: boolean;
  includeDiagrams: boolean;
  includeMediaRefs: boolean;
  includeExecutionSummary: boolean;
  includeObservations: boolean;
}

export const DEFAULT_WORKOUT_EXPORT_OPTIONS: WorkoutExportOptions = {
  orientation: 'portrait',
  includeCrestAndInstitution: true,
  includeMetadata: true,
  includeObjectives: true,
  includeBlocksAndExercises: true,
  includeLoadsAndCues: true,
  includeMaterials: true,
  includeDiagrams: true,
  includeMediaRefs: true,
  includeExecutionSummary: true,
  includeObservations: true,
};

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
      // fallback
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

function dataUrlToBytes(dataUrl: string): Uint8Array | null {
  try {
    const parts = dataUrl.split(',');
    if (parts.length < 2) return null;
    const bin = atob(parts[1]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

export async function exportWorkoutLabPDF(params: {
  workout: DailyWorkoutLab;
  institutionName: string;
  institutionInitials: string;
  institutionPrimaryColor: string;
  institutionLogoUrl?: string;
  mediaAssets: PlanningMediaAsset[];
  options: WorkoutExportOptions;
}): Promise<void> {
  const { workout, institutionName, institutionInitials, institutionPrimaryColor, institutionLogoUrl, mediaAssets, options } = params;
  const doc = new jsPDF({ orientation: options.orientation, unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 36;
  let cursorY = 34;

  if (options.includeCrestAndInstitution) {
    const crest = await resolveCrestPng(institutionLogoUrl, institutionInitials, institutionPrimaryColor);
    doc.setFillColor(16, 18, 24);
    doc.roundedRect(marginX, cursorY, pageWidth - marginX * 2, 64, 6, 6, 'F');
    doc.addImage(crest.dataUrl, 'PNG', marginX + 10, cursorY + 9, 46, 46);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(institutionName.toUpperCase(), marginX + 68, cursorY + 24);
    doc.setFontSize(10.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(218, 224, 234);
    doc.text(`${workout.code} · ${workout.title || 'Entrenamiento SportPro'}`, marginX + 68, cursorY + 44);
    cursorY += 76;
  } else {
    doc.setFontSize(15);
    doc.setFont('helvetica', 'bold');
    doc.text(`${workout.code} · ${workout.title || 'Entrenamiento SportPro'}`, marginX, cursorY + 14);
    cursorY += 28;
  }

  if (options.includeMetadata) {
    autoTable(doc, {
      startY: cursorY,
      margin: { left: marginX, right: marginX },
      body: [
        ['Deporte / Equipo', `${workout.sport} · ${workout.teamName}`, 'Categoría / Grupo', `${workout.categoryName} · ${workout.groupName}`],
        ['Fecha / Horario', `${workout.dateISO} (${workout.dayLabel}) · ${workout.startTime}–${workout.endTime}`, 'Duración / Intensidad', `${workout.estimatedDurationMin} min · RPE ${workout.targetRpe}/10 (${workout.expectedIntensity})`],
        ['Entrenador / PF', `${workout.headCoach} / ${workout.fitnessCoach}`, 'Lugar / Participantes', `${workout.venue} · ${workout.participantCount} atletas`],
      ],
      theme: 'grid',
      styles: { fontSize: 8.5, cellPadding: 5, textColor: [24, 28, 36] },
      columnStyles: {
        0: { fontStyle: 'bold', fillColor: [241, 245, 249], cellWidth: 105 },
        2: { fontStyle: 'bold', fillColor: [241, 245, 249], cellWidth: 105 },
      },
    });
    cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14;
  }

  if (options.includeObjectives) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(180, 24, 48);
    doc.text('OBJETIVOS DE LA SESIÓN', marginX, cursorY);
    cursorY += 13;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(30, 35, 45);
    const objStr = `${workout.mainObjective}${
      workout.secondaryObjectives.length > 0 ? `\nSecundarios: ${workout.secondaryObjectives.join(' · ')}` : ''
    }`;
    const wrapped = doc.splitTextToSize(objStr, pageWidth - marginX * 2);
    doc.text(wrapped, marginX, cursorY);
    cursorY += wrapped.length * 11 + 10;
  }

  if (options.includeBlocksAndExercises) {
    const rows: string[][] = [];
    workout.blocks.forEach((blk) => {
      const blkEx = workout.exercises.filter((e) => e.blockId === blk.id);
      if (blkEx.length === 0) {
        rows.push([`${blk.name} (${blk.durationMin}m)`, 'Bloque sin ejercicios asignados', '-', '-', blk.objective || '-']);
      } else {
        blkEx.forEach((slot) => {
          const loadStr = options.includeLoadsAndCues
            ? [
                slot.sets ? `${slot.sets} ser.` : '',
                slot.reps || slot.setsReps || '',
                slot.loadKg ? `${slot.loadKg} kg` : '',
                slot.distanceMeters ? `${slot.distanceMeters} m` : '',
                slot.durationSec ? `${slot.durationSec}s` : `${slot.durationMin}m`,
                slot.restBetweenSetsSec ? `Pausa ${slot.restBetweenSetsSec}s` : '',
              ]
                .filter(Boolean)
                .join(' · ')
            : `${slot.durationMin} min`;
          const cues = options.includeLoadsAndCues
            ? slot.technicalCues || slot.notes || '-'
            : slot.specificObjective || '-';
          rows.push([`${blk.name}\n(${blk.durationMin} min)`, slot.exerciseName, loadStr, `RPE ${slot.intensityRpe}`, cues]);
        });
      }
    });

    autoTable(doc, {
      startY: cursorY,
      margin: { left: marginX, right: marginX },
      head: [['Bloque', 'Ejercicio / Estación', 'Dosificación / Carga / Descanso', 'RPE', 'Indicaciones Técnicas']],
      body: rows,
      theme: 'grid',
      headStyles: { fillColor: [255, 41, 75], textColor: [255, 255, 255], fontSize: 8 },
      styles: { fontSize: 7.8, cellPadding: 4.5 },
    });
    cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14;
  }

  if (options.includeMaterials && workout.materials.length > 0) {
    if (cursorY > pageHeight - 110) {
      doc.addPage();
      cursorY = 36;
    }
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(180, 24, 48);
    doc.text('MATERIALES NECESARIOS', marginX, cursorY);
    cursorY += 8;
    autoTable(doc, {
      startY: cursorY,
      margin: { left: marginX, right: marginX },
      head: [['Elemento', 'Cantidad', 'Unidad', 'Notas']],
      body: workout.materials.map((m) => [m.name, String(m.quantity), m.unit, m.notes || '-']),
      theme: 'striped',
      headStyles: { fillColor: [25, 28, 36], fontSize: 8 },
      styles: { fontSize: 8, cellPadding: 4 },
    });
    cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14;
  }

  if (options.includeDiagrams && workout.diagrams.some((d) => d.attachedToWorkout && d.previewDataUrl)) {
    for (const diag of workout.diagrams.filter((d) => d.attachedToWorkout && d.previewDataUrl)) {
      if (cursorY > pageHeight - 230) {
        doc.addPage();
        cursorY = 36;
      }
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(18, 22, 30);
      doc.text(`PIZARRA TÁCTICA: ${diag.title} (${diag.surface})`, marginX, cursorY);
      cursorY += 8;
      try {
        doc.addImage(diag.previewDataUrl!, 'PNG', marginX, cursorY, Math.min(360, pageWidth - marginX * 2), 180);
        cursorY += 192;
      } catch {
        cursorY += 14;
      }
    }
  }

  if (options.includeMediaRefs && workout.mediaAssetIds.length > 0) {
    const linked = mediaAssets.filter((m) => workout.mediaAssetIds.includes(m.id));
    if (linked.length > 0) {
      if (cursorY > pageHeight - 90) {
        doc.addPage();
        cursorY = 36;
      }
      doc.setFontSize(9.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(180, 24, 48);
      doc.text('MULTIMEDIA VINCULADA', marginX, cursorY);
      cursorY += 12;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(40, 45, 55);
      linked.slice(0, 12).forEach((m) => {
        doc.text(`• [${m.mediaType.toUpperCase()}] ${m.title} (${m.fileName})`, marginX, cursorY);
        cursorY += 11;
      });
      cursorY += 6;
    }
  }

  if (options.includeExecutionSummary && workout.execution.finalizedAtISO) {
    if (cursorY > pageHeight - 100) {
      doc.addPage();
      cursorY = 36;
    }
    const cmp = computePlannedVsActualSummary(workout);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(16, 185, 129);
    doc.text('RESUMEN DE EJECUCIÓN (PLANIFICADO VS REAL)', marginX, cursorY);
    cursorY += 8;
    autoTable(doc, {
      startY: cursorY,
      margin: { left: marginX, right: marginX },
      head: [['Métrica', 'Planificado', 'Real Ejecutado', 'Diferencia']],
      body: [
        ['Duración', `${cmp.plannedDuration} min`, `${cmp.actualDuration} min`, `${cmp.durationDelta >= 0 ? '+' : ''}${cmp.durationDelta} min`],
        ['Ejercicios', `${cmp.plannedExercises}`, `${cmp.completedExercises} completados`, `${cmp.compliancePct}% cumplimiento`],
        ['Intensidad RPE', `${cmp.plannedRpe}/10`, `${cmp.actualRpe}/10`, `${cmp.actualLoadAu} AU`],
      ],
      theme: 'grid',
      headStyles: { fillColor: [16, 185, 129], fontSize: 8 },
      styles: { fontSize: 8, cellPadding: 4 },
    });
    cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;
  }

  if (options.includeObservations && workout.generalObservations) {
    if (cursorY > pageHeight - 80) {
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
    const wrapped = doc.splitTextToSize(workout.generalObservations, pageWidth - marginX * 2);
    doc.text(wrapped, marginX, cursorY);
  }

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFontSize(7.5);
    doc.setTextColor(120, 126, 140);
    doc.text(`${institutionName} · SportPro Training Lab · Página ${p} de ${totalPages}`, marginX, pageHeight - 16);
  }

  doc.save(`sportpro_entrenamiento_${workout.code}_${workout.dateISO}.pdf`);
}

export async function exportWorkoutLabDOCX(params: {
  workout: DailyWorkoutLab;
  institutionName: string;
  institutionInitials: string;
  institutionPrimaryColor: string;
  institutionLogoUrl?: string;
  options: WorkoutExportOptions;
}): Promise<void> {
  const { workout, institutionName, institutionInitials, institutionPrimaryColor, institutionLogoUrl, options } = params;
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
                  new Paragraph({ children: [new TextRun({ text: institutionName.toUpperCase(), bold: true, color: 'FFFFFF', size: 26 })] }),
                  new Paragraph({ children: [new TextRun({ text: `${workout.code} · ${workout.title || 'Entrenamiento SportPro'}`, color: 'E2E8F0', size: 20 })] }),
                ],
              }),
            ],
          }),
        ],
      })
    );
  } else {
    children.push(
      new Paragraph({ children: [new TextRun({ text: `${workout.code} · ${workout.title}`, bold: true, size: 28 })] })
    );
  }

  if (options.includeMetadata) {
    children.push(
      new Paragraph({
        spacing: { before: 140, after: 80 },
        children: [
          new TextRun({ text: 'Deporte / Categoría: ', bold: true }),
          new TextRun(`${workout.sport} · ${workout.categoryName} (${workout.groupName})   |   `),
          new TextRun({ text: 'Fecha: ', bold: true }),
          new TextRun(`${workout.dateISO} ${workout.startTime}–${workout.endTime} (${workout.estimatedDurationMin} min)   |   `),
          new TextRun({ text: 'Responsables: ', bold: true }),
          new TextRun(`${workout.headCoach} / ${workout.fitnessCoach}`),
        ],
      })
    );
  }

  if (options.includeObjectives) {
    children.push(
      new Paragraph({
        spacing: { before: 120, after: 80 },
        children: [new TextRun({ text: `OBJETIVO PRINCIPAL: `, bold: true, color: 'C81E3A' }), new TextRun(workout.mainObjective)],
      })
    );
  }

  if (options.includeBlocksAndExercises) {
    const rows: TableRow[] = [
      new TableRow({
        children: ['Bloque', 'Ejercicio', 'Dosificación / Carga', 'RPE', 'Indicaciones'].map(
          (h) =>
            new TableCell({
              shading: { type: ShadingType.CLEAR, fill: 'FF294B', color: 'auto' },
              children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, color: 'FFFFFF', size: 18 })] })],
            })
        ),
      }),
    ];

    workout.blocks.forEach((blk) => {
      const blkEx = workout.exercises.filter((e) => e.blockId === blk.id);
      blkEx.forEach((slot) => {
        const load = `${slot.sets || 3}x${slot.reps || slot.setsReps}${slot.loadKg ? ` · ${slot.loadKg} kg` : ''}${slot.restBetweenSetsSec ? ` · ${slot.restBetweenSetsSec}s pausa` : ''}`;
        rows.push(
          new TableRow({
            children: [
              `${blk.name} (${blk.durationMin}m)`,
              slot.exerciseName,
              load,
              `${slot.intensityRpe}/10`,
              slot.technicalCues || slot.notes || '-',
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
      });
    });

    children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }));
  }

  if (options.includeMaterials && workout.materials.length > 0) {
    children.push(
      new Paragraph({
        spacing: { before: 180, after: 60 },
        children: [new TextRun({ text: 'MATERIALES:', bold: true, color: 'C81E3A' })],
      }),
      new Paragraph({
        text: workout.materials.map((m) => `${m.quantity} ${m.unit} ${m.name}`).join(' · '),
      })
    );
  }

  if (options.includeDiagrams) {
    for (const diag of workout.diagrams.filter((d) => d.attachedToWorkout && d.previewDataUrl)) {
      const bytes = diag.previewDataUrl ? dataUrlToBytes(diag.previewDataUrl) : null;
      if (bytes) {
        children.push(
          new Paragraph({
            spacing: { before: 180, after: 60 },
            children: [new TextRun({ text: `PIZARRA TÁCTICA: ${diag.title}`, bold: true })],
          }),
          new Paragraph({
            children: [new ImageRun({ data: bytes, transformation: { width: 420, height: 220 }, type: 'png' })],
          })
        );
      }
    }
  }

  if (options.includeObservations && workout.generalObservations) {
    children.push(
      new Paragraph({
        spacing: { before: 180 },
        children: [new TextRun({ text: 'OBSERVACIONES: ', bold: true }), new TextRun(workout.generalObservations)],
      })
    );
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              orientation: options.orientation === 'landscape' ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, `sportpro_entrenamiento_${workout.code}_${workout.dateISO}.docx`);
}

export async function exportWorkoutLabXLSX(params: {
  workout: DailyWorkoutLab;
  institutionName: string;
}): Promise<void> {
  const { workout, institutionName } = params;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'SportPro Training Lab';

  const infoSheet = wb.addWorksheet('Resumen_Sesion');
  infoSheet.addRow([institutionName.toUpperCase(), `${workout.code} · ${workout.title}`]);
  infoSheet.getRow(1).font = { bold: true, size: 13 };
  infoSheet.addRow(['Deporte', workout.sport, 'Categoría', `${workout.categoryName} · ${workout.groupName}`]);
  infoSheet.addRow(['Fecha', workout.dateISO, 'Horario', `${workout.startTime} - ${workout.endTime}`]);
  infoSheet.addRow(['Duración (min)', workout.estimatedDurationMin, 'RPE / Carga', `RPE ${workout.targetRpe} (${workout.loadAu} AU)`]);
  infoSheet.addRow(['DT / PF', `${workout.headCoach} / ${workout.fitnessCoach}`, 'Lugar', workout.venue]);
  infoSheet.addRow(['Objetivo principal', workout.mainObjective]);
  infoSheet.addRow(['Observaciones', workout.generalObservations]);

  const blkSheet = wb.addWorksheet('Bloques_y_Ejercicios');
  const head = blkSheet.addRow(['Bloque', 'Duración Bloque', 'Ejercicio', 'Series', 'Reps/Tiempo', 'Carga (kg)', 'Distancia (m)', 'Descanso (s)', 'RPE', 'RIR', 'Tempo', 'Indicaciones']);
  head.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFF294B' } };
  });

  workout.blocks.forEach((blk) => {
    workout.exercises
      .filter((e) => e.blockId === blk.id)
      .forEach((slot) => {
        blkSheet.addRow([
          blk.name,
          `${blk.durationMin} min`,
          slot.exerciseName,
          slot.sets ?? '',
          slot.reps || slot.setsReps,
          slot.loadKg ?? '',
          slot.distanceMeters ?? '',
          slot.restBetweenSetsSec ?? '',
          slot.intensityRpe,
          slot.rir ?? '',
          slot.tempo || '',
          slot.technicalCues || slot.notes,
        ]);
      });
  });

  const matSheet = wb.addWorksheet('Materiales');
  matSheet.addRow(['Material', 'Cantidad', 'Unidad', 'Notas']);
  workout.materials.forEach((m) => matSheet.addRow([m.name, m.quantity, m.unit, m.notes || '']));

  const partSheet = wb.addWorksheet('Participantes');
  partSheet.addRow(['Deportista', 'Categoría', 'Estado', 'RPE', 'Observación']);
  workout.participants.forEach((p) => partSheet.addRow([p.athleteName, p.roleOrCat, p.status, p.rpe, p.note]));

  [infoSheet, blkSheet, matSheet, partSheet].forEach((ws) => {
    ws.columns.forEach((c) => {
      c.width = 20;
    });
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, `sportpro_entrenamiento_${workout.code}_${workout.dateISO}.xlsx`);
}
