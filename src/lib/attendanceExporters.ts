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
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';
import ExcelJS from 'exceljs';
import {
  AttendanceCellRecord,
  AttendanceMark,
  AttendancePlayer,
  PlayerAttendanceStats,
  ResolvedSession,
  SPANISH_MONTHS,
  computePlayerMonthlyStats,
} from './attendanceCalendar';
import crestEmblemImg from '../assets/images/sportpro_crest_emblem_1796738274937.jpg';

export interface AttendanceExportPayload {
  institutionName: string;
  institutionInitials: string;
  institutionPrimaryColor: string;
  institutionLogoUrl?: string;
  month: number;
  year: number;
  categoryLabel: string;
  professorName: string;
  teamOrActivity?: string;
  orientation: 'landscape' | 'portrait';
  includeStatsColumns: boolean;
  fileNameBase: string;
  players: AttendancePlayer[];
  sessions: ResolvedSession[];
  monthMatrix: Record<string, Record<string, AttendanceCellRecord>>;
  referenceTodayISO?: string;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Loads institutional crest image as PNG dataUrl + Uint8Array with guaranteed canvas fallback
 * so PDF and DOCX exports always include a crisp emblem even offline or if remote URL blocks CORS.
 */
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
      canvas.width = 128;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 128, 128);
        ctx.drawImage(img, 0, 0, 128, 128);
        const dataUrl = canvas.toDataURL('image/png');
        const bin = atob(dataUrl.split(',')[1]);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return { dataUrl, bytes };
      }
    } catch {
      // Fall through to vector crest canvas
    }
  }

  // Guaranteed crisp institutional shield fallback on Canvas
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = primaryColor || '#C83246';
  ctx.beginPath();
  ctx.moveTo(64, 8);
  ctx.lineTo(116, 26);
  ctx.lineTo(110, 78);
  ctx.quadraticCurveTo(64, 120, 64, 120);
  ctx.quadraticCurveTo(18, 78, 18, 78);
  ctx.lineTo(12, 26);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((initials || 'SP').slice(0, 3).toUpperCase(), 64, 62);

  const dataUrl = canvas.toDataURL('image/png');
  const bin = atob(dataUrl.split(',')[1]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { dataUrl, bytes };
}

function getMarkColors(mark: AttendanceMark): {
  bgHex: string;
  fgHex: string;
  bgRgb: [number, number, number];
  fgRgb: [number, number, number];
} {
  switch (mark) {
    case 'P':
      return { bgHex: 'D1FAE5', fgHex: '15803D', bgRgb: [209, 250, 229], fgRgb: [21, 128, 61] };
    case 'A':
      return { bgHex: 'FECACA', fgHex: 'B91C1C', bgRgb: [254, 202, 202], fgRgb: [185, 28, 28] };
    case 'T':
      return { bgHex: 'FEF3C7', fgHex: 'B45309', bgRgb: [254, 243, 199], fgRgb: [180, 83, 9] };
    case 'J':
      return { bgHex: 'DBEAFE', fgHex: '1D4ED8', bgRgb: [219, 234, 254], fgRgb: [29, 78, 216] };
    default:
      return { bgHex: 'FFFFFF', fgHex: '0F172A', bgRgb: [255, 255, 255], fgRgb: [15, 23, 42] };
  }
}

export async function exportAttendancePDF(payload: AttendanceExportPayload): Promise<void> {
  const monthLabel = `${SPANISH_MONTHS[payload.month - 1].toUpperCase()} ${payload.year}`;
  const doc = new jsPDF({
    orientation: payload.orientation,
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 10;
  const crest = await resolveCrestPng(
    payload.institutionLogoUrl,
    payload.institutionInitials,
    payload.institutionPrimaryColor
  );

  const drawHeader = () => {
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageWidth, 28, 'F');

    doc.addImage(crest.dataUrl, 'PNG', marginX, 6, 11, 11);

    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(payload.institutionName.toUpperCase(), marginX + 13.5, 10.5);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(`Categoría: ${payload.categoryLabel}`, marginX, 22);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('PLANILLA DE ASISTENCIA', pageWidth / 2, 11.5, { align: 'center' });

    doc.setFontSize(10.5);
    doc.text(monthLabel, pageWidth / 2, 17.5, { align: 'center' });

    if (payload.teamOrActivity) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      doc.text(payload.teamOrActivity, pageWidth / 2, 22, { align: 'center' });
    }

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(`Profesor: ${payload.professorName}`, pageWidth - marginX, 22, { align: 'right' });

    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.6);
    doc.line(marginX, 24.5, pageWidth - marginX, 24.5);
  };

  const headRow: string[] = [
    'N°',
    'APELLIDOS Y NOMBRES',
    ...payload.sessions.map((s) => `${s.shortDay}\n${s.ddmm}`),
  ];
  if (payload.includeStatsColumns) {
    headRow.push('P', 'A', 'T', 'J', '%');
  }

  const bodyRows: string[][] = payload.players.map((pl, idx) => {
    const row: string[] = [
      String(idx + 1),
      pl.fullName.toUpperCase(),
      ...payload.sessions.map((ses) => {
        if (ses.isHoliday) return '—';
        return payload.monthMatrix[ses.id]?.[pl.id]?.mark || '';
      }),
    ];
    if (payload.includeStatsColumns) {
      const st = computePlayerMonthlyStats(
        pl.id,
        payload.sessions,
        payload.monthMatrix,
        payload.referenceTodayISO
      );
      row.push(String(st.present), String(st.absent), String(st.late), String(st.justified), `${st.ratePct}%`);
    }
    return row;
  });

  const dateColCount = payload.sessions.length;
  const statsStartIdx = 2 + dateColCount;
  const availableWidth = pageWidth - marginX * 2;
  const numColWidth = 9;
  const nameColWidth = payload.orientation === 'landscape' ? 54 : 44;
  const summaryWidth = payload.includeStatsColumns ? 5 * 8.5 : 0;
  const dateColWidth = Math.max(
    8,
    Math.min(18, (availableWidth - numColWidth - nameColWidth - summaryWidth) / Math.max(1, dateColCount))
  );

  const columnStyles: Record<number, { cellWidth?: number; halign?: 'left' | 'center' | 'right'; fontStyle?: 'bold' | 'normal' }> = {
    0: { cellWidth: numColWidth, halign: 'center' },
    1: { cellWidth: nameColWidth, halign: 'left' },
  };
  for (let i = 0; i < dateColCount; i++) {
    columnStyles[2 + i] = { cellWidth: dateColWidth, halign: 'center', fontStyle: 'bold' };
  }
  if (payload.includeStatsColumns) {
    for (let s = 0; s < 5; s++) {
      columnStyles[statsStartIdx + s] = { cellWidth: 8.5, halign: 'center', fontStyle: 'bold' };
    }
  }

  autoTable(doc, {
    head: [headRow],
    body: bodyRows,
    startY: 27,
    margin: { top: 27, right: marginX, bottom: 13, left: marginX },
    theme: 'grid',
    showHead: 'everyPage',
    rowPageBreak: 'avoid',
    styles: {
      font: 'helvetica',
      fontSize: dateColCount > 16 ? 7 : 8,
      cellPadding: { top: 1.8, right: 1.2, bottom: 1.8, left: 1.2 },
      lineColor: [148, 163, 184],
      lineWidth: 0.2,
      textColor: [15, 23, 42],
      valign: 'middle',
    },
    headStyles: {
      fillColor: [17, 24, 39],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
      lineColor: [51, 65, 85],
      lineWidth: 0.2,
    },
    columnStyles,
    didParseCell: (data) => {
      if (data.section === 'head' && data.column.index === 1) {
        data.cell.styles.halign = 'left';
      }
      if (data.section === 'body' && data.column.index >= 2 && data.column.index < statsStartIdx) {
        const val = String(data.cell.raw || '');
        if (val === 'P' || val === 'A' || val === 'T' || val === 'J') {
          const colors = getMarkColors(val);
          data.cell.styles.fillColor = colors.bgRgb;
          data.cell.styles.textColor = colors.fgRgb;
          data.cell.styles.fontStyle = 'bold';
        } else if (val === '—') {
          data.cell.styles.fillColor = [241, 245, 249];
          data.cell.styles.textColor = [100, 116, 139];
        }
      }
    },
    didDrawPage: () => {
      drawHeader();
    },
  });

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Referencias: P = Presente · A = Ausente · T = Tarde · J = Justificada · ${payload.institutionName}`,
      marginX,
      pageHeight - 6
    );
    doc.text(`Página ${p} de ${totalPages}`, pageWidth - marginX, pageHeight - 6, { align: 'right' });
  }

  doc.save(`${payload.fileNameBase}.pdf`);
}

export async function exportAttendanceDOCX(payload: AttendanceExportPayload): Promise<void> {
  const monthLabel = `${SPANISH_MONTHS[payload.month - 1].toUpperCase()} ${payload.year}`;
  const crest = await resolveCrestPng(
    payload.institutionLogoUrl,
    payload.institutionInitials,
    payload.institutionPrimaryColor
  );

  const thinBorder = { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' };
  const darkBorder = { style: BorderStyle.SINGLE, size: 4, color: '334155' };
  const noBorder = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };

  const headerBannerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: {
      top: noBorder,
      left: noBorder,
      right: noBorder,
      insideHorizontal: noBorder,
      insideVertical: noBorder,
      bottom: { style: BorderStyle.SINGLE, size: 12, color: '0F172A' },
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 34, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.BOTTOM,
            margins: { bottom: 100 },
            children: [
              new Paragraph({
                children: [
                  new ImageRun({
                    data: crest.bytes,
                    transformation: { width: 32, height: 32 },
                    type: 'png',
                  }),
                  new TextRun({ text: '  ' }),
                  new TextRun({
                    text: payload.institutionName.toUpperCase(),
                    bold: true,
                    size: 20,
                    color: '334155',
                    font: 'Calibri',
                  }),
                ],
              }),
              new Paragraph({
                spacing: { before: 60 },
                children: [
                  new TextRun({
                    text: `Categoría: ${payload.categoryLabel}`,
                    bold: true,
                    size: 18,
                    color: '0F172A',
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 36, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.BOTTOM,
            margins: { bottom: 100 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: 'PLANILLA DE ASISTENCIA',
                    bold: true,
                    size: 28,
                    color: '0F172A',
                    font: 'Calibri',
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: monthLabel,
                    bold: true,
                    size: 22,
                    color: '0F172A',
                    font: 'Calibri',
                  }),
                ],
              }),
              ...(payload.teamOrActivity
                ? [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: payload.teamOrActivity,
                          size: 16,
                          color: '475569',
                          font: 'Calibri',
                        }),
                      ],
                    }),
                  ]
                : []),
            ],
          }),
          new TableCell({
            width: { size: 30, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.BOTTOM,
            margins: { bottom: 100 },
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: `Profesor: ${payload.professorName}`,
                    bold: true,
                    size: 18,
                    color: '0F172A',
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const colCount = 2 + payload.sessions.length + (payload.includeStatsColumns ? 5 : 0);
  const numPct = 4;
  const namePct = 22;
  const statsTotalPct = payload.includeStatsColumns ? 16 : 0;
  const datePct = Number(((100 - numPct - namePct - statsTotalPct) / Math.max(1, payload.sessions.length)).toFixed(2));

  const makeHeaderCell = (lines: string[], widthPct: number, align: typeof AlignmentType[keyof typeof AlignmentType]) =>
    new TableCell({
      width: { size: widthPct, type: WidthType.PERCENTAGE },
      shading: { type: ShadingType.CLEAR, fill: '111827', color: '111827' },
      verticalAlign: VerticalAlign.CENTER,
      margins: { top: 80, bottom: 80, left: 60, right: 60 },
      borders: { top: darkBorder, bottom: darkBorder, left: darkBorder, right: darkBorder },
      children: lines.map(
        (ln) =>
          new Paragraph({
            alignment: align,
            children: [
              new TextRun({
                text: ln,
                bold: true,
                size: colCount > 18 ? 15 : 17,
                color: 'FFFFFF',
                font: 'Calibri',
              }),
            ],
          })
      ),
    });

  const headerRow = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: [
      makeHeaderCell(['N°'], numPct, AlignmentType.CENTER),
      makeHeaderCell(['APELLIDOS Y NOMBRES'], namePct, AlignmentType.LEFT),
      ...payload.sessions.map((s) => makeHeaderCell([s.shortDay, s.ddmm], datePct, AlignmentType.CENTER)),
      ...(payload.includeStatsColumns
        ? ['P', 'A', 'T', 'J', '%'].map((h) => makeHeaderCell([h], 3.2, AlignmentType.CENTER))
        : []),
    ],
  });

  const dataRows = payload.players.map((pl, idx) => {
    const stats = computePlayerMonthlyStats(
      pl.id,
      payload.sessions,
      payload.monthMatrix,
      payload.referenceTodayISO
    );

    const cells: TableCell[] = [
      new TableCell({
        width: { size: numPct, type: WidthType.PERCENTAGE },
        verticalAlign: VerticalAlign.CENTER,
        margins: { top: 65, bottom: 65, left: 40, right: 40 },
        borders: { top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: String(idx + 1), size: 17, font: 'Calibri', color: '0F172A' })],
          }),
        ],
      }),
      new TableCell({
        width: { size: namePct, type: WidthType.PERCENTAGE },
        verticalAlign: VerticalAlign.CENTER,
        margins: { top: 65, bottom: 65, left: 80, right: 60 },
        borders: { top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder },
        children: [
          new Paragraph({
            alignment: AlignmentType.LEFT,
            children: [
              new TextRun({
                text: pl.fullName.toUpperCase(),
                size: colCount > 18 ? 15 : 17,
                font: 'Calibri',
                color: '0F172A',
              }),
            ],
          }),
        ],
      }),
    ];

    for (const ses of payload.sessions) {
      const mark: AttendanceMark = ses.isHoliday ? '' : payload.monthMatrix[ses.id]?.[pl.id]?.mark || '';
      const display = ses.isHoliday ? '—' : mark;
      const c = getMarkColors(mark);
      const fill = ses.isHoliday ? 'F1F5F9' : c.bgHex;

      cells.push(
        new TableCell({
          width: { size: datePct, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill, color: fill },
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 65, bottom: 65, left: 30, right: 30 },
          borders: { top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: display,
                  bold: Boolean(mark),
                  size: colCount > 18 ? 16 : 18,
                  font: 'Calibri',
                  color: ses.isHoliday ? '64748B' : c.fgHex,
                }),
              ],
            }),
          ],
        })
      );
    }

    if (payload.includeStatsColumns) {
      const vals = [
        String(stats.present),
        String(stats.absent),
        String(stats.late),
        String(stats.justified),
        `${stats.ratePct}%`,
      ];
      for (const val of vals) {
        cells.push(
          new TableCell({
            width: { size: 3.2, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.CENTER,
            margins: { top: 65, bottom: 65, left: 30, right: 30 },
            borders: { top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: val, bold: true, size: 16, font: 'Calibri', color: '0F172A' })],
              }),
            ],
          })
        );
      }
    }

    return new TableRow({ cantSplit: true, children: cells });
  });

  const mainTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    rows: [headerRow, ...dataRows],
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              orientation:
                payload.orientation === 'landscape'
                  ? PageOrientation.LANDSCAPE
                  : PageOrientation.PORTRAIT,
              width: payload.orientation === 'landscape' ? 16838 : 11906,
              height: payload.orientation === 'landscape' ? 11906 : 16838,
            },
            margin: { top: 560, bottom: 560, left: 560, right: 560 },
          },
        },
        children: [
          headerBannerTable,
          new Paragraph({ spacing: { before: 140 }, children: [] }),
          mainTable,
          new Paragraph({
            spacing: { before: 160 },
            children: [
              new TextRun({
                text: 'Referencias: P = Presente (verde)   ·   A = Ausente (rojo)   ·   T = Tarde (amarillo)   ·   J = Justificada (azul)   ·   Documento generado por SportPro.',
                size: 16,
                color: '475569',
                font: 'Calibri',
              }),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerBlobDownload(blob, `${payload.fileNameBase}.docx`);
}

function toExcelColLetter(colNumber1Based: number): string {
  let n = colNumber1Based;
  let col = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    col = String.fromCharCode(65 + rem) + col;
    n = Math.floor((n - 1) / 26);
  }
  return col;
}

export async function exportAttendanceXLSX(payload: AttendanceExportPayload): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'SportPro';
  wb.created = new Date();

  const monthLabel = `${SPANISH_MONTHS[payload.month - 1].toUpperCase()} ${payload.year}`;
  const ws = wb.addWorksheet('Planilla Mensual', {
    views: [{ state: 'frozen', xSplit: 2, ySplit: 6 }],
    pageSetup: {
      paperSize: 9, // A4
      orientation: payload.orientation,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  });

  const totalDateCols = payload.sessions.length;
  const totalCols = 2 + totalDateCols + 5; // N°, Name, dates..., P, A, T, J, %
  const lastColLetter = toExcelColLetter(totalCols);

  // Header metadata rows
  ws.mergeCells(`A1:${lastColLetter}1`);
  const titleCell = ws.getCell('A1');
  titleCell.value = `${payload.institutionName.toUpperCase()} — PLANILLA DE ASISTENCIA (${monthLabel})`;
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF0F172A' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(1).height = 24;

  ws.mergeCells(`A2:${lastColLetter}2`);
  const subCell = ws.getCell('A2');
  subCell.value = `Categoría: ${payload.categoryLabel}   |   Profesor: ${payload.professorName}${
    payload.teamOrActivity ? `   |   Equipo/Actividad: ${payload.teamOrActivity}` : ''
  }`;
  subCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF334155' } };
  subCell.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(2).height = 18;

  ws.mergeCells(`A3:${lastColLetter}3`);
  const legendCell = ws.getCell('A3');
  legendCell.value = 'Códigos editables: P = Presente · A = Ausente · T = Tarde · J = Ausencia Justificada';
  legendCell.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF64748B' } };
  legendCell.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.getRow(4).height = 8;

  // Row 6 = Table Header
  const headerRowIdx = 6;
  const headers = [
    'N°',
    'APELLIDOS Y NOMBRES',
    ...payload.sessions.map((s) => `${s.shortDay}\n${s.ddmm}`),
    'Presentes',
    'Ausentes',
    'Tarde',
    'Justif.',
    '% Asist.',
  ];

  const headerRow = ws.getRow(headerRowIdx);
  headerRow.values = headers;
  headerRow.height = 30;

  for (let c = 1; c <= totalCols; c++) {
    const cell = headerRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF111827' } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = {
      horizontal: c === 2 ? 'left' : 'center',
      vertical: 'middle',
      wrapText: true,
    };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF334155' } },
      bottom: { style: 'thin', color: { argb: 'FF334155' } },
      left: { style: 'thin', color: { argb: 'FF334155' } },
      right: { style: 'thin', color: { argb: 'FF334155' } },
    };
  }

  ws.getColumn(1).width = 6;
  ws.getColumn(2).width = 30;
  for (let i = 0; i < totalDateCols; i++) {
    ws.getColumn(3 + i).width = 9;
  }
  for (let s = 0; s < 5; s++) {
    ws.getColumn(3 + totalDateCols + s).width = 10;
  }

  const firstDateColLetter = toExcelColLetter(3);
  const lastDateColLetter = toExcelColLetter(2 + totalDateCols);
  const pColIdx = 3 + totalDateCols;
  const aColIdx = 4 + totalDateCols;
  const tColIdx = 5 + totalDateCols;
  const jColIdx = 6 + totalDateCols;
  const pctColIdx = 7 + totalDateCols;

  const firstDataRow = headerRowIdx + 1;
  const playerStatsList: Array<{ player: AttendancePlayer; stats: PlayerAttendanceStats }> = [];

  payload.players.forEach((pl, idx) => {
    const rIdx = firstDataRow + idx;
    const row = ws.getRow(rIdx);
    row.height = 21;

    row.getCell(1).value = idx + 1;
    row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };

    row.getCell(2).value = pl.fullName.toUpperCase();
    row.getCell(2).alignment = { horizontal: 'left', vertical: 'middle' };

    payload.sessions.forEach((ses, sIdx) => {
      const col = 3 + sIdx;
      const cell = row.getCell(col);
      const mark = ses.isHoliday ? '' : payload.monthMatrix[ses.id]?.[pl.id]?.mark || '';
      cell.value = ses.isHoliday ? 'FER' : mark;
      cell.alignment = { horizontal: 'center', vertical: 'middle' };

      if (ses.isHoliday) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
        cell.font = { name: 'Calibri', size: 9, color: { argb: 'FF64748B' } };
      } else {
        const mc = getMarkColors(mark);
        if (mark) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${mc.bgHex}` } };
          cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: `FF${mc.fgHex}` } };
        }
      }
    });

    const stats = computePlayerMonthlyStats(
      pl.id,
      payload.sessions,
      payload.monthMatrix,
      payload.referenceTodayISO
    );
    playerStatsList.push({ player: pl, stats });

    if (totalDateCols > 0) {
      const range = `${firstDateColLetter}${rIdx}:${lastDateColLetter}${rIdx}`;
      const pL = toExcelColLetter(pColIdx);
      const aL = toExcelColLetter(aColIdx);
      const tL = toExcelColLetter(tColIdx);

      row.getCell(pColIdx).value = { formula: `COUNTIF(${range},"P")`, result: stats.present };
      row.getCell(aColIdx).value = { formula: `COUNTIF(${range},"A")`, result: stats.absent };
      row.getCell(tColIdx).value = { formula: `COUNTIF(${range},"T")`, result: stats.late };
      row.getCell(jColIdx).value = { formula: `COUNTIF(${range},"J")`, result: stats.justified };
      row.getCell(pctColIdx).value = {
        formula: `IF((${pL}${rIdx}+${tL}${rIdx}+${aL}${rIdx})>0, (${pL}${rIdx}+${tL}${rIdx})/(${pL}${rIdx}+${tL}${rIdx}+${aL}${rIdx}), 1)`,
        result: stats.ratePct / 100,
      };
      row.getCell(pctColIdx).numFmt = '0%';
    } else {
      row.getCell(pColIdx).value = 0;
      row.getCell(aColIdx).value = 0;
      row.getCell(tColIdx).value = 0;
      row.getCell(jColIdx).value = 0;
      row.getCell(pctColIdx).value = 1;
      row.getCell(pctColIdx).numFmt = '0%';
    }

    for (let c = 1; c <= totalCols; c++) {
      const cell = row.getCell(c);
      if (c >= pColIdx) {
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        cell.font = { name: 'Calibri', size: 10, bold: c === pctColIdx };
      }
      cell.border = {
        top: { style: 'thin', color: { argb: 'FF94A3B8' } },
        bottom: { style: 'thin', color: { argb: 'FF94A3B8' } },
        left: { style: 'thin', color: { argb: 'FF94A3B8' } },
        right: { style: 'thin', color: { argb: 'FF94A3B8' } },
      };
    }
  });

  // Totals row
  const lastDataRow = Math.max(firstDataRow, firstDataRow + payload.players.length - 1);
  const totalsRowIdx = lastDataRow + 1;
  const totalsRow = ws.getRow(totalsRowIdx);
  totalsRow.height = 22;
  totalsRow.getCell(1).value = '';
  totalsRow.getCell(2).value = 'TOTAL PRESENTES POR JORNADA';
  totalsRow.getCell(2).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };

  for (let i = 0; i < totalDateCols; i++) {
    const colIdx = 3 + i;
    const colL = toExcelColLetter(colIdx);
    const ses = payload.sessions[i];
    const countP = payload.players.filter(
      (pl) => payload.monthMatrix[ses.id]?.[pl.id]?.mark === 'P' || payload.monthMatrix[ses.id]?.[pl.id]?.mark === 'T'
    ).length;
    totalsRow.getCell(colIdx).value =
      payload.players.length > 0
        ? {
            formula: `COUNTIF(${colL}${firstDataRow}:${colL}${lastDataRow},"P")+COUNTIF(${colL}${firstDataRow}:${colL}${lastDataRow},"T")`,
            result: countP,
          }
        : 0;
    totalsRow.getCell(colIdx).alignment = { horizontal: 'center', vertical: 'middle' };
  }

  for (let s = 0; s < 4; s++) {
    const colIdx = pColIdx + s;
    const colL = toExcelColLetter(colIdx);
    totalsRow.getCell(colIdx).value =
      payload.players.length > 0
        ? { formula: `SUM(${colL}${firstDataRow}:${colL}${lastDataRow})`, result: 0 }
        : 0;
    totalsRow.getCell(colIdx).alignment = { horizontal: 'center', vertical: 'middle' };
  }
  const pctColL = toExcelColLetter(pctColIdx);
  totalsRow.getCell(pctColIdx).value =
    payload.players.length > 0
      ? { formula: `AVERAGE(${pctColL}${firstDataRow}:${pctColL}${lastDataRow})`, result: 1 }
      : 1;
  totalsRow.getCell(pctColIdx).numFmt = '0%';
  totalsRow.getCell(pctColIdx).alignment = { horizontal: 'center', vertical: 'middle' };

  for (let c = 1; c <= totalCols; c++) {
    const cell = totalsRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    cell.border = {
      top: { style: 'medium', color: { argb: 'FF0F172A' } },
      bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
      left: { style: 'thin', color: { argb: 'FF94A3B8' } },
      right: { style: 'thin', color: { argb: 'FF94A3B8' } },
    };
  }

  // Add Excel AutoFilter on table headers
  ws.autoFilter = {
    from: { row: headerRowIdx, column: 1 },
    to: { row: lastDataRow, column: totalCols },
  };

  // Add Conditional Formatting so editing P/A/T/J in Excel updates colors live
  if (totalDateCols > 0 && payload.players.length > 0) {
    const cfRef = `${firstDateColLetter}${firstDataRow}:${lastDateColLetter}${lastDataRow}`;
    const cfRules: Array<{ val: AttendanceMark; bg: string; fg: string }> = [
      { val: 'P', bg: 'FFD1FAE5', fg: 'FF15803D' },
      { val: 'A', bg: 'FFFECACA', fg: 'FFB91C1C' },
      { val: 'T', bg: 'FFFEF3C7', fg: 'FFB45309' },
      { val: 'J', bg: 'FFDBEAFE', fg: 'FF1D4ED8' },
    ];
    for (const rule of cfRules) {
      ws.addConditionalFormatting({
        ref: cfRef,
        rules: [
          {
            type: 'cellIs',
            operator: 'equal',
            priority: 1,
            formulae: [`"${rule.val}"`],
            style: {
              fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: rule.bg } },
              font: { bold: true, color: { argb: rule.fg } },
            },
          },
        ],
      });
    }
  }

  // Sheet 2: Resumen Estadístico
  const ws2 = wb.addWorksheet('Resumen Estadístico', {
    views: [{ state: 'frozen', xSplit: 0, ySplit: 4 }],
  });

  ws2.mergeCells('A1:J1');
  ws2.getCell('A1').value = `${payload.institutionName.toUpperCase()} — RESUMEN ESTADÍSTICO (${monthLabel})`;
  ws2.getCell('A1').font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FF0F172A' } };
  ws2.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
  ws2.getRow(1).height = 24;

  ws2.mergeCells('A2:J2');
  ws2.getCell('A2').value = `Categoría: ${payload.categoryLabel}  ·  Profesor: ${payload.professorName}`;
  ws2.getCell('A2').font = { name: 'Calibri', size: 10, color: { argb: 'FF475569' } };
  ws2.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };

  const sumHeaders = [
    'N°',
    'Apellidos y Nombres',
    'Código',
    'Categoría',
    'Equipo / Sector',
    'Entrenamientos Programados',
    'Presentes',
    'Ausentes',
    'Tardanzas',
    'Justificadas',
    '% Asistencia',
  ];
  const hRow2 = ws2.getRow(4);
  hRow2.values = sumHeaders;
  hRow2.height = 24;
  for (let c = 1; c <= sumHeaders.length; c++) {
    const cell = hRow2.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF111827' } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { horizontal: c === 2 ? 'left' : 'center', vertical: 'middle' };
  }

  playerStatsList.forEach(({ player, stats }, idx) => {
    const r = ws2.getRow(5 + idx);
    r.values = [
      idx + 1,
      player.fullName.toUpperCase(),
      player.code,
      player.category,
      player.team,
      stats.scheduledSessions,
      stats.present,
      stats.absent,
      stats.late,
      stats.justified,
      stats.ratePct / 100,
    ];
    r.getCell(11).numFmt = '0%';
    for (let c = 1; c <= sumHeaders.length; c++) {
      r.getCell(c).alignment = { horizontal: c === 2 ? 'left' : 'center', vertical: 'middle' };
      r.getCell(c).border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      };
    }
  });

  [6, 30, 12, 16, 18, 22, 12, 12, 12, 12, 14].forEach((w, i) => {
    ws2.getColumn(i + 1).width = w;
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBlobDownload(blob, `${payload.fileNameBase}.xlsx`);
}

export function exportAttendanceCSV(payload: AttendanceExportPayload): void {
  const header = [
    'N°',
    'Apellidos y Nombres',
    'Codigo',
    'Categoria',
    'Equipo',
    ...payload.sessions.map((s) => `${s.shortDay} ${s.ddmm}`),
    'Programados',
    'Presentes',
    'Ausentes',
    'Tardanzas',
    'Justificadas',
    '% Asistencia',
  ];

  const rows = payload.players.map((pl, idx) => {
    const stats = computePlayerMonthlyStats(
      pl.id,
      payload.sessions,
      payload.monthMatrix,
      payload.referenceTodayISO
    );
    return [
      idx + 1,
      pl.fullName.replace(/,/g, ' '),
      pl.code,
      pl.category.replace(/,/g, ' '),
      pl.team.replace(/,/g, ' '),
      ...payload.sessions.map((s) => (s.isHoliday ? 'FERIADO' : payload.monthMatrix[s.id]?.[pl.id]?.mark || '')),
      stats.scheduledSessions,
      stats.present,
      stats.absent,
      stats.late,
      stats.justified,
      `${stats.ratePct}%`,
    ];
  });

  const csv = [header, ...rows].map((r) => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerBlobDownload(blob, `${payload.fileNameBase}.csv`);
}
