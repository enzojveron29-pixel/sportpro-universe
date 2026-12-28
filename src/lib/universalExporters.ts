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
import crestEmblemImg from '../assets/images/sportpro_crest_emblem_1796738274937.jpg';

export type UniversalExportFormat = 'pdf' | 'docx' | 'xlsx' | 'csv' | 'json' | 'print';

export interface UniversalExportColumn {
  key: string;
  label: string;
  width?: number;
}

export interface UniversalExportDocument {
  /** Short slug used for filenames (sanitized automatically) */
  fileBaseName: string;
  /** Main document title */
  title: string;
  /** Subtitle / area / module context */
  subtitle?: string;
  /** Institution metadata */
  institutionName?: string;
  institutionInitials?: string;
  institutionPrimaryColor?: string;
  institutionLogoUrl?: string;
  /** Key/value metadata pairs shown in the header grid */
  metadata?: Array<{ label: string; value: string }>;
  /** Optional KPI summary cards */
  kpis?: Array<{ label: string; value: string }>;
  /** Table columns */
  columns: UniversalExportColumn[];
  /** Table data rows */
  rows: Array<Record<string, string | number | boolean | null | undefined>>;
  /** Optional checklist / protocol steps */
  checklist?: string[];
  /** Optional general observations or instructions */
  notes?: string;
  /** Number of blank rows generated when exporting a printable blank template */
  blankRowCount?: number;
  /** Optional signature roles at bottom of document */
  signatureLabels?: string[];
}

export interface UniversalExportOptions {
  blankTemplate?: boolean;
  orientation?: 'portrait' | 'landscape';
  includeChecklist?: boolean;
  includeSignatures?: boolean;
}

function sanitizeFilename(raw: string): string {
  return (
    raw
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 64) || 'sportpro_documento'
  );
}

function buildFilename(base: string, ext: string, blankTemplate: boolean): string {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const suffix = blankTemplate ? '_plantilla' : '';
  return `${sanitizeFilename(base)}${suffix}_${dateStamp}.${ext}`;
}

/** Prevents spreadsheet formula injection (CSV/Excel cells starting with =, +, -, @, tab, CR) */
export function sanitizeSpreadsheetCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1800);
}

function hexToRgb(hex: string | undefined): [number, number, number] {
  const clean = (hex || '#C83246').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [200, 50, 70];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function hexClean(hex: string | undefined): string {
  const clean = (hex || 'C83246').replace('#', '').toUpperCase();
  return /^[0-9A-F]{6}$/.test(clean) ? clean : 'C83246';
}

function getEffectiveRows(
  doc: UniversalExportDocument,
  blankTemplate: boolean
): string[][] {
  if (blankTemplate) {
    const count = Math.max(8, Math.min(35, doc.blankRowCount ?? 14));
    return Array.from({ length: count }, () => doc.columns.map(() => ''));
  }
  if (doc.rows.length === 0) {
    return Array.from({ length: 8 }, () => doc.columns.map(() => ''));
  }
  return doc.rows.map((row) =>
    doc.columns.map((col) => {
      const val = row[col.key];
      if (val === null || val === undefined) return '';
      if (typeof val === 'boolean') return val ? 'Sí' : 'No';
      return String(val);
    })
  );
}

async function resolveCrestPng(
  logoUrl: string | undefined,
  initials: string,
  primaryColor: string
): Promise<{ dataUrl: string; bytes: Uint8Array }> {
  const candidates = [logoUrl, crestEmblemImg].filter(Boolean) as string[];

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
      canvas.width = 112;
      canvas.height = 112;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 112, 112);
        ctx.drawImage(img, 0, 0, 112, 112);
        const dataUrl = canvas.toDataURL('image/png');
        const bin = atob(dataUrl.split(',')[1]);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
        return { dataUrl, bytes };
      }
    } catch {
      // fallback to drawn shield
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = 112;
  canvas.height = 112;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 112, 112);
  ctx.fillStyle = primaryColor || '#C83246';
  ctx.beginPath();
  ctx.moveTo(56, 8);
  ctx.lineTo(100, 24);
  ctx.lineTo(94, 70);
  ctx.quadraticCurveTo(56, 104, 56, 104);
  ctx.quadraticCurveTo(18, 70, 18, 70);
  ctx.lineTo(12, 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((initials || 'SP').slice(0, 3).toUpperCase(), 56, 58);

  const dataUrl = canvas.toDataURL('image/png');
  const bin = atob(dataUrl.split(',')[1]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return { dataUrl, bytes };
}

/* ============================================================================
 * 1) PDF (A4 Vertical / Horizontal + Plantilla en Blanco)
 * ============================================================================ */
export async function exportUniversalPDF(
  docData: UniversalExportDocument,
  options: UniversalExportOptions = {}
): Promise<void> {
  const blank = Boolean(options.blankTemplate);
  const orientation =
    options.orientation ?? (docData.columns.length >= 6 ? 'landscape' : 'portrait');
  const includeChecklist = options.includeChecklist ?? true;
  const includeSignatures = options.includeSignatures ?? true;

  const pdf = new jsPDF({ orientation, unit: 'pt', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const marginX = 32;
  const [ar, ag, ab] = hexToRgb(docData.institutionPrimaryColor);
  let y = 28;

  const crest = await resolveCrestPng(
    docData.institutionLogoUrl,
    docData.institutionInitials || 'SP',
    docData.institutionPrimaryColor || '#C83246'
  );

  // Header Banner
  pdf.setFillColor(15, 23, 42);
  pdf.roundedRect(marginX, y, pageWidth - marginX * 2, 58, 6, 6, 'F');
  pdf.setFillColor(ar, ag, ab);
  pdf.rect(marginX, y + 54, pageWidth - marginX * 2, 4, 'F');
  pdf.addImage(crest.dataUrl, 'PNG', marginX + 10, y + 7, 42, 42);

  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.text((docData.institutionName || 'SPORTPRO UNIVERSE').toUpperCase(), marginX + 62, y + 21);
  pdf.setFontSize(13);
  const docTitle = blank ? `${docData.title} (PLANTILLA EN BLANCO)` : docData.title;
  pdf.text(pdf.splitTextToSize(docTitle, pageWidth - marginX * 2 - 76)[0] || docTitle, marginX + 62, y + 38);
  if (docData.subtitle) {
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.5);
    pdf.setTextColor(203, 213, 225);
    pdf.text(docData.subtitle.slice(0, 110), marginX + 62, y + 50);
  }
  y += 72;

  // Metadata Grid
  const metaItems = [
    ...(docData.metadata || []),
    { label: 'Fecha de emisión', value: new Date().toLocaleDateString('es-AR') },
    { label: 'Formato', value: blank ? 'Plantilla lista para completar' : `Reporte (${docData.rows.length} registros)` },
  ];
  const metaRows: string[][] = [];
  for (let i = 0; i < metaItems.length; i += 2) {
    const a = metaItems[i];
    const b = metaItems[i + 1];
    metaRows.push([a.label, blank && a.label.toLowerCase().includes('fecha') ? '____/____/______' : a.value, b?.label || '', b?.value || '']);
  }
  autoTable(pdf, {
    startY: y,
    margin: { left: marginX, right: marginX },
    body: metaRows,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 4.5, textColor: [15, 23, 42] },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [241, 245, 249], cellWidth: 105 },
      2: { fontStyle: 'bold', fillColor: [241, 245, 249], cellWidth: 105 },
    },
  });
  y = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;

  // KPI strip
  if (!blank && docData.kpis && docData.kpis.length > 0) {
    autoTable(pdf, {
      startY: y,
      margin: { left: marginX, right: marginX },
      head: [docData.kpis.map((k) => k.label)],
      body: [docData.kpis.map((k) => k.value)],
      theme: 'grid',
      headStyles: { fillColor: [241, 245, 249], textColor: [71, 85, 105], fontSize: 7.5, halign: 'center' },
      styles: { fontSize: 10, fontStyle: 'bold', halign: 'center', cellPadding: 6, textColor: [15, 23, 42] },
    });
    y = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;
  }

  // Main Table
  const effectiveRows = getEffectiveRows(docData, blank);
  autoTable(pdf, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [docData.columns.map((c) => c.label)],
    body: effectiveRows,
    theme: blank ? 'grid' : 'striped',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontSize: 8,
      cellPadding: 5,
    },
    styles: {
      fontSize: 7.8,
      cellPadding: blank ? 10 : 4.5,
      textColor: [30, 41, 59],
      minCellHeight: blank ? 22 : undefined,
      overflow: 'linebreak',
    },
  });
  y = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14;

  // Checklist / Steps
  if (includeChecklist && docData.checklist && docData.checklist.length > 0) {
    if (y > pageHeight - 100) {
      pdf.addPage();
      y = 32;
    }
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.setTextColor(ar, ag, ab);
    pdf.text('LISTA DE VERIFICACIÓN / PASOS', marginX, y);
    y += 10;
    autoTable(pdf, {
      startY: y,
      margin: { left: marginX, right: marginX },
      body: docData.checklist.map((step) => ['[  ]', step]),
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 5, textColor: [30, 41, 59] },
      columnStyles: { 0: { cellWidth: 28, halign: 'center', fontStyle: 'bold' } },
    });
    y = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14;
  }

  // Notes box
  if (blank || docData.notes) {
    if (y > pageHeight - 90) {
      pdf.addPage();
      y = 32;
    }
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.setTextColor(ar, ag, ab);
    pdf.text('OBSERVACIONES', marginX, y);
    y += 6;
    pdf.setDrawColor(203, 213, 225);
    pdf.rect(marginX, y, pageWidth - marginX * 2, blank ? 46 : 36);
    if (!blank && docData.notes) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor(51, 65, 85);
      pdf.text(pdf.splitTextToSize(docData.notes, pageWidth - marginX * 2 - 12), marginX + 6, y + 13);
    }
    y += blank ? 60 : 50;
  }

  // Signature block
  if (includeSignatures) {
    const labels = docData.signatureLabels?.length
      ? docData.signatureLabels
      : ['Responsable / Profesor', 'Coordinación / Dirección'];
    if (y > pageHeight - 60) {
      pdf.addPage();
      y = 48;
    }
    const slotWidth = (pageWidth - marginX * 2 - 40) / labels.length;
    pdf.setDrawColor(100, 116, 139);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(71, 85, 105);
    labels.forEach((lbl, idx) => {
      const startX = marginX + idx * (slotWidth + 40 / Math.max(1, labels.length - 1));
      pdf.line(startX, y + 22, startX + slotWidth - 8, y + 22);
      pdf.text(lbl, startX + (slotWidth - 8) / 2, y + 34, { align: 'center' });
    });
  }

  // Footer pagination
  const totalPages = pdf.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    pdf.setPage(p);
    pdf.setFontSize(7.5);
    pdf.setTextColor(148, 163, 184);
    pdf.text(
      `${docData.institutionName || 'SPORTPRO UNIVERSE'} · ${docData.title} · Página ${p} de ${totalPages}`,
      pageWidth / 2,
      pageHeight - 16,
      { align: 'center' }
    );
  }

  pdf.save(buildFilename(docData.fileBaseName, 'pdf', blank));
}

/* ============================================================================
 * 2) WORD (.docx editable + Plantilla en Blanco)
 * ============================================================================ */
export async function exportUniversalDOCX(
  docData: UniversalExportDocument,
  options: UniversalExportOptions = {}
): Promise<void> {
  const blank = Boolean(options.blankTemplate);
  const orientation =
    options.orientation ?? (docData.columns.length >= 6 ? 'landscape' : 'portrait');
  const includeChecklist = options.includeChecklist ?? true;
  const includeSignatures = options.includeSignatures ?? true;
  const accentHex = hexClean(docData.institutionPrimaryColor);

  const crest = await resolveCrestPng(
    docData.institutionLogoUrl,
    docData.institutionInitials || 'SP',
    docData.institutionPrimaryColor || '#C83246'
  );

  const thinBorder = {
    style: BorderStyle.SINGLE,
    size: 4,
    color: 'CBD5E1',
  };
  const borders = {
    top: thinBorder,
    bottom: thinBorder,
    left: thinBorder,
    right: thinBorder,
  };

  const children: Array<Paragraph | Table> = [];

  // Header table with crest
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 12, type: WidthType.PERCENTAGE },
              shading: { type: ShadingType.CLEAR, fill: '0F172A' },
              borders,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new ImageRun({
                      data: crest.bytes,
                      transformation: { width: 42, height: 42 },
                      type: 'png',
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 88, type: WidthType.PERCENTAGE },
              shading: { type: ShadingType.CLEAR, fill: '0F172A' },
              borders,
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: (docData.institutionName || 'SPORTPRO UNIVERSE').toUpperCase(),
                      bold: true,
                      color: 'FFFFFF',
                      size: 20,
                    }),
                  ],
                }),
                new Paragraph({
                  children: [
                    new TextRun({
                      text: blank ? `${docData.title} (PLANTILLA EN BLANCO)` : docData.title,
                      bold: true,
                      color: 'F8FAFC',
                      size: 24,
                    }),
                  ],
                }),
                ...(docData.subtitle
                  ? [
                      new Paragraph({
                        children: [
                          new TextRun({
                            text: docData.subtitle,
                            color: 'CBD5E1',
                            size: 16,
                          }),
                        ],
                      }),
                    ]
                  : []),
              ],
            }),
          ],
        }),
      ],
    })
  );

  children.push(new Paragraph({ text: '' }));

  // Metadata table
  const metaList = [
    ...(docData.metadata || []),
    { label: 'Fecha de emisión', value: blank ? '____/____/______' : new Date().toLocaleDateString('es-AR') },
    { label: 'Modalidad', value: blank ? 'Plantilla editable / imprimible' : `${docData.rows.length} registros` },
  ];
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: metaList.map(
        (m) =>
          new TableRow({
            children: [
              new TableCell({
                width: { size: 30, type: WidthType.PERCENTAGE },
                shading: { type: ShadingType.CLEAR, fill: 'F1F5F9' },
                borders,
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: m.label, bold: true, size: 18, color: '0F172A' })],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 70, type: WidthType.PERCENTAGE },
                borders,
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: m.value || ' ', size: 18, color: '334155' })],
                  }),
                ],
              }),
            ],
          })
      ),
    })
  );

  children.push(new Paragraph({ text: '' }));

  // Data Table
  const effectiveRows = getEffectiveRows(docData, blank);
  children.push(
    new Paragraph({
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: blank ? 'PLANILLA PARA COMPLETAR' : 'REGISTRO DE DATOS',
          bold: true,
          color: accentHex,
          size: 20,
        }),
      ],
    })
  );

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          tableHeader: true,
          children: docData.columns.map(
            (col) =>
              new TableCell({
                shading: { type: ShadingType.CLEAR, fill: '0F172A' },
                borders,
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: col.label, bold: true, color: 'FFFFFF', size: 17 })],
                  }),
                ],
              })
          ),
        }),
        ...effectiveRows.map(
          (row, rIdx) =>
            new TableRow({
              children: row.map(
                (val) =>
                  new TableCell({
                    shading: !blank && rIdx % 2 === 1 ? { type: ShadingType.CLEAR, fill: 'F8FAFC' } : undefined,
                    borders,
                    children: [
                      new Paragraph({
                        spacing: blank ? { before: 120, after: 120 } : { before: 40, after: 40 },
                        children: [new TextRun({ text: val || ' ', size: 17, color: '1E293B' })],
                      }),
                    ],
                  })
              ),
            })
        ),
      ],
    })
  );

  // Checklist
  if (includeChecklist && docData.checklist && docData.checklist.length > 0) {
    children.push(new Paragraph({ text: '' }));
    children.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: 'LISTA DE VERIFICACIÓN / PASOS',
            bold: true,
            color: accentHex,
            size: 20,
          }),
        ],
      })
    );
    docData.checklist.forEach((step) => {
      children.push(
        new Paragraph({
          spacing: { after: 60 },
          children: [new TextRun({ text: `☐  ${step}`, size: 18, color: '1E293B' })],
        })
      );
    });
  }

  // Notes
  if (blank || docData.notes) {
    children.push(new Paragraph({ text: '' }));
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [new TextRun({ text: 'OBSERVACIONES', bold: true, color: accentHex, size: 20 })],
      })
    );
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                borders,
                children: [
                  new Paragraph({
                    spacing: { before: blank ? 220 : 80, after: blank ? 220 : 80 },
                    children: [
                      new TextRun({
                        text: blank ? ' ' : docData.notes || ' ',
                        size: 18,
                        color: '334155',
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      })
    );
  }

  // Signatures
  if (includeSignatures) {
    const labels = docData.signatureLabels?.length
      ? docData.signatureLabels
      : ['Responsable / Profesor', 'Coordinación / Dirección'];
    children.push(new Paragraph({ text: '' }));
    children.push(new Paragraph({ text: '' }));
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: labels.map(
              (lbl) =>
                new TableCell({
                  borders: {
                    top: { style: BorderStyle.SINGLE, size: 6, color: '475569' },
                    bottom: { style: BorderStyle.NONE },
                    left: { style: BorderStyle.NONE },
                    right: { style: BorderStyle.NONE },
                  },
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: { before: 80 },
                      children: [new TextRun({ text: lbl, size: 17, color: '475569' })],
                    }),
                  ],
                })
            ),
          }),
        ],
      })
    );
  }

  const wordDoc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              orientation:
                orientation === 'landscape' ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(wordDoc);
  triggerBlobDownload(blob, buildFilename(docData.fileBaseName, 'docx', blank));
}

/* ============================================================================
 * 3) EXCEL (.xlsx formateado + Plantilla en Blanco)
 * ============================================================================ */
export async function exportUniversalXLSX(
  docData: UniversalExportDocument,
  options: UniversalExportOptions = {}
): Promise<void> {
  const blank = Boolean(options.blankTemplate);
  const wb = new ExcelJS.Workbook();
  wb.creator = docData.institutionName || 'SPORTPRO UNIVERSE';
  wb.created = new Date();

  const accentArgb = `FF${hexClean(docData.institutionPrimaryColor)}`;

  // Sheet 1: Resumen & Metadatos
  const summarySheet = wb.addWorksheet('Resumen');
  summarySheet.addRow([
    sanitizeSpreadsheetCell((docData.institutionName || 'SPORTPRO UNIVERSE').toUpperCase()),
    sanitizeSpreadsheetCell(blank ? `${docData.title} (PLANTILLA)` : docData.title),
  ]);
  summarySheet.getRow(1).font = { bold: true, size: 13, color: { argb: 'FFFFFFFF' } };
  summarySheet.getRow(1).eachCell((c) => {
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  });
  if (docData.subtitle) {
    summarySheet.addRow(['Subtítulo / Área', sanitizeSpreadsheetCell(docData.subtitle)]);
  }
  summarySheet.addRow(['Fecha de emisión', new Date().toLocaleDateString('es-AR')]);
  summarySheet.addRow(['Tipo de archivo', blank ? 'Plantilla en blanco lista para completar' : `Exportación de ${docData.rows.length} registros`]);
  (docData.metadata || []).forEach((m) => {
    summarySheet.addRow([sanitizeSpreadsheetCell(m.label), sanitizeSpreadsheetCell(m.value)]);
  });
  if (!blank && docData.kpis && docData.kpis.length > 0) {
    summarySheet.addRow([]);
    const kpiTitle = summarySheet.addRow(['INDICADORES CLAVE', 'VALOR']);
    kpiTitle.eachCell((c) => {
      c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: accentArgb } };
    });
    docData.kpis.forEach((k) => {
      summarySheet.addRow([sanitizeSpreadsheetCell(k.label), sanitizeSpreadsheetCell(k.value)]);
    });
  }
  if (docData.checklist && docData.checklist.length > 0) {
    summarySheet.addRow([]);
    const chkHead = summarySheet.addRow(['LISTA DE VERIFICACIÓN', 'ESTADO']);
    chkHead.eachCell((c) => {
      c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } };
    });
    docData.checklist.forEach((step) => {
      summarySheet.addRow([sanitizeSpreadsheetCell(step), '[ ] Pendiente']);
    });
  }
  summarySheet.columns = [{ width: 32 }, { width: 48 }];

  // Sheet 2: Data / Blank template table
  const sheetName = blank ? 'Plantilla' : 'Datos';
  const dataSheet = wb.addWorksheet(sheetName, {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  const headerRow = dataSheet.addRow(docData.columns.map((c) => sanitizeSpreadsheetCell(c.label)));
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10.5 };
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: accentArgb } };
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
  });

  const effectiveRows = getEffectiveRows(docData, blank);
  effectiveRows.forEach((rowVals, idx) => {
    const r = dataSheet.addRow(rowVals.map((v) => sanitizeSpreadsheetCell(v)));
    r.height = blank ? 22 : 19;
    r.eachCell({ includeEmpty: true }, (cell) => {
      if (!blank && idx % 2 === 1) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      }
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
      cell.alignment = { vertical: 'middle', wrapText: true };
    });
  });

  dataSheet.columns = docData.columns.map((c) => ({
    width: Math.max(14, Math.min(44, c.width ?? Math.max(16, c.label.length + 6))),
  }));
  dataSheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(1, effectiveRows.length + 1), column: Math.max(1, docData.columns.length) },
  };

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBlobDownload(blob, buildFilename(docData.fileBaseName, 'xlsx', blank));
}

/* ============================================================================
 * 4) CSV (UTF-8 BOM compatible con Excel + sanitización anti-fórmulas)
 * ============================================================================ */
export function exportUniversalCSV(
  docData: UniversalExportDocument,
  options: UniversalExportOptions = {}
): void {
  const blank = Boolean(options.blankTemplate);
  const escapeCsv = (val: unknown): string => {
    const safe = sanitizeSpreadsheetCell(val);
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const header = docData.columns.map((c) => escapeCsv(c.label)).join(',');
  const effectiveRows = blank
    ? Array.from({ length: 1 }, () => docData.columns.map(() => ''))
    : getEffectiveRows(docData, false);
  const body = effectiveRows.map((row) => row.map(escapeCsv).join(',')).join('\r\n');
  const csv = `\uFEFF${header}\r\n${body}`;
  triggerBlobDownload(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    buildFilename(docData.fileBaseName, 'csv', blank)
  );
}

/* ============================================================================
 * 5) JSON (Respaldo estructurado portátil)
 * ============================================================================ */
export function exportUniversalJSON(docData: UniversalExportDocument): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    institution: docData.institutionName || 'SPORTPRO UNIVERSE',
    title: docData.title,
    subtitle: docData.subtitle || '',
    metadata: docData.metadata || [],
    kpis: docData.kpis || [],
    columns: docData.columns,
    rows: docData.rows,
    checklist: docData.checklist || [],
    notes: docData.notes || '',
  };
  triggerBlobDownload(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' }),
    buildFilename(docData.fileBaseName, 'json', false)
  );
}

/* ============================================================================
 * 6) IMPRESIÓN DIRECTA SEGURA (Portal A4 en página + Vista previa + PDF fallback)
 *    Evita iframes 0x0 y setTimeout que pierden el gesto de usuario en Chrome/iframes.
 * ============================================================================ */
let activePrintCleanup: (() => void) | null = null;

function buildPrintableBodyMarkup(
  docData: UniversalExportDocument,
  options: UniversalExportOptions = {}
): { markup: string; orientation: 'portrait' | 'landscape'; title: string } {
  const blank = Boolean(options.blankTemplate);
  const orientation =
    options.orientation ?? (docData.columns.length >= 6 ? 'landscape' : 'portrait');
  const includeChecklist = options.includeChecklist ?? true;
  const includeSignatures = options.includeSignatures ?? true;
  const accent = `#${hexClean(docData.institutionPrimaryColor)}`;
  const effectiveRows = getEffectiveRows(docData, blank);
  const sigLabels = docData.signatureLabels?.length
    ? docData.signatureLabels
    : ['Responsable / Profesor', 'Coordinación / Dirección'];

  const metaItems = [
    ...(docData.metadata || []),
    {
      label: 'Fecha de emisión',
      value: blank ? '____/____/______' : new Date().toLocaleDateString('es-AR'),
    },
    {
      label: 'Modalidad',
      value: blank ? 'Plantilla imprimible' : `${docData.rows.length} registros`,
    },
  ];

  const markup = `
    <div class="sp-uprint-sheet">
      <div class="sp-uprint-banner" style="border-bottom:4px solid ${accent};">
        <div class="sp-uprint-inst">${escapeHtml(docData.institutionName || 'SPORTPRO UNIVERSE')}</div>
        <h1>${escapeHtml(blank ? `${docData.title} (PLANTILLA EN BLANCO)` : docData.title)}</h1>
        ${docData.subtitle ? `<div class="sp-uprint-sub">${escapeHtml(docData.subtitle)}</div>` : ''}
      </div>
      <table class="sp-uprint-meta">
        <tbody>
          ${metaItems
            .map((m) => `<tr><th>${escapeHtml(m.label)}</th><td>${escapeHtml(m.value)}</td></tr>`)
            .join('')}
        </tbody>
      </table>
      ${
        !blank && docData.kpis && docData.kpis.length > 0
          ? `<div class="sp-uprint-kpis">${docData.kpis
              .map(
                (k) =>
                  `<div class="sp-uprint-kpi"><div class="l">${escapeHtml(k.label)}</div><div class="v">${escapeHtml(k.value)}</div></div>`
              )
              .join('')}</div>`
          : ''
      }
      <div class="sp-uprint-section" style="color:${accent};">${blank ? 'Planilla para completar' : 'Detalle de registros'}</div>
      <table class="sp-uprint-data">
        <thead>
          <tr>${docData.columns.map((c) => `<th>${escapeHtml(c.label)}</th>`).join('')}</tr>
        </thead>
        <tbody>
          ${effectiveRows
            .map(
              (r) =>
                `<tr>${r
                  .map(
                    (cell) =>
                      `<td style="padding:${blank ? '11px 8px' : '6px 8px'};">${escapeHtml(cell) || '&nbsp;'}</td>`
                  )
                  .join('')}</tr>`
            )
            .join('')}
        </tbody>
      </table>
      ${
        includeChecklist && docData.checklist && docData.checklist.length > 0
          ? `<div class="sp-uprint-section" style="color:${accent};">Lista de verificación / Pasos</div><div class="sp-uprint-checklist">${docData.checklist
              .map((s) => `<div>&#9744;&nbsp; ${escapeHtml(s)}</div>`)
              .join('')}</div>`
          : ''
      }
      ${
        blank || docData.notes
          ? `<div class="sp-uprint-section" style="color:${accent};">Observaciones</div><div class="sp-uprint-notes" style="min-height:${blank ? '64px' : '40px'};">${blank ? '&nbsp;' : escapeHtml(docData.notes)}</div>`
          : ''
      }
      ${
        includeSignatures
          ? `<div class="sp-uprint-sigs">${sigLabels.map((l) => `<div class="sp-uprint-sig">${escapeHtml(l)}</div>`).join('')}</div>`
          : ''
      }
    </div>`;

  return { markup, orientation, title: docData.title };
}

function injectUniversalPrintStyles(orientation: 'portrait' | 'landscape'): HTMLStyleElement {
  const existing = document.getElementById('sp-universal-print-style');
  if (existing) existing.remove();
  const styleEl = document.createElement('style');
  styleEl.id = 'sp-universal-print-style';
  styleEl.textContent = `
    .sp-uprint-sheet { font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #0f172a; background: #ffffff; font-size: 11px; line-height: 1.38; }
    .sp-uprint-banner { background: #0f172a; color: #ffffff; padding: 14px 18px; border-radius: 8px; margin-bottom: 12px; }
    .sp-uprint-inst { font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; color: #cbd5e1; font-weight: 700; }
    .sp-uprint-banner h1 { margin: 3px 0 2px; font-size: 17px; font-weight: 800; color: #ffffff; }
    .sp-uprint-sub { font-size: 10.5px; color: #cbd5e1; }
    .sp-uprint-meta { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    .sp-uprint-meta th, .sp-uprint-meta td { border: 1px solid #cbd5e1; padding: 5px 8px; text-align: left; font-size: 10px; color: #0f172a; }
    .sp-uprint-meta th { background: #f1f5f9; width: 22%; font-weight: 700; }
    .sp-uprint-kpis { display: flex; gap: 8px; margin-bottom: 12px; }
    .sp-uprint-kpi { flex: 1; border: 1px solid #cbd5e1; border-radius: 6px; padding: 7px 10px; text-align: center; background: #f8fafc; }
    .sp-uprint-kpi .l { font-size: 9px; color: #475569; text-transform: uppercase; font-weight: 700; }
    .sp-uprint-kpi .v { font-size: 14px; font-weight: 800; margin-top: 2px; color: #0f172a; }
    .sp-uprint-data { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
    .sp-uprint-data th { background: #0f172a; color: #ffffff; border: 1px solid #0f172a; padding: 6px 8px; font-size: 10px; text-align: left; }
    .sp-uprint-data td { border: 1px solid #cbd5e1; font-size: 10px; vertical-align: top; color: #0f172a; }
    .sp-uprint-data tbody tr:nth-child(even) td { background: #f8fafc; }
    .sp-uprint-section { font-size: 10px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; margin: 12px 0 6px; }
    .sp-uprint-checklist { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 12px; margin-bottom: 12px; }
    .sp-uprint-checklist div { margin: 4px 0; font-size: 10.5px; color: #0f172a; }
    .sp-uprint-notes { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; margin-bottom: 18px; color: #0f172a; }
    .sp-uprint-sigs { display: flex; gap: 36px; margin-top: 32px; page-break-inside: avoid; break-inside: avoid; }
    .sp-uprint-sig { flex: 1; border-top: 1px solid #475569; text-align: center; padding-top: 5px; font-size: 10px; color: #475569; }
    #sportpro-universal-print-overlay { position: fixed; inset: 0; z-index: 2147483640; background: rgba(2, 6, 23, 0.82); display: flex; flex-direction: column; padding: 14px; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }
    .sp-uprint-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; background: #0f172a; color: #ffffff; border: 1px solid rgba(255,255,255,0.14); border-radius: 14px; padding: 10px 14px; margin-bottom: 12px; box-shadow: 0 12px 32px rgba(0,0,0,0.45); }
    .sp-uprint-toolbar-title { font-size: 13px; font-weight: 700; }
    .sp-uprint-toolbar-hint { font-size: 11px; color: #94a3b8; }
    .sp-uprint-toolbar-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .sp-uprint-btn { border: 1px solid rgba(255,255,255,0.2); background: rgba(255,255,255,0.08); color: #ffffff; font-size: 12px; font-weight: 700; padding: 8px 14px; border-radius: 10px; cursor: pointer; }
    .sp-uprint-btn:hover { background: rgba(255,255,255,0.16); }
    .sp-uprint-btn-primary { background: #e11d48; border-color: #e11d48; color: #ffffff; }
    .sp-uprint-btn-primary:hover { background: #f43f5e; }
    .sp-uprint-btn-pdf { background: #0284c7; border-color: #0284c7; color: #ffffff; }
    .sp-uprint-btn-pdf:hover { background: #0ea5e9; }
    .sp-uprint-scroll { flex: 1; overflow: auto; display: flex; justify-content: center; align-items: flex-start; padding-bottom: 24px; }
    .sp-uprint-paper { width: 100%; max-width: ${orientation === 'landscape' ? '297mm' : '210mm'}; background: #ffffff; color: #0f172a; padding: 14mm; border-radius: 10px; box-shadow: 0 18px 50px rgba(0,0,0,0.55); }
    #sportpro-universal-print-root { display: none; }
    @media print {
      @page { size: A4 ${orientation}; margin: 12mm; }
      body.sp-universal-print-active #sportpro-universal-print-overlay { display: none !important; }
      body.sp-universal-print-active #sportpro-universal-print-root { display: block !important; background: #ffffff !important; color: #0f172a !important; }
      body.sp-universal-print-active .sp-uprint-banner,
      body.sp-universal-print-active .sp-uprint-data th,
      body.sp-universal-print-active .sp-uprint-meta th,
      body.sp-universal-print-active .sp-uprint-kpi { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    }
  `;
  document.head.appendChild(styleEl);
  return styleEl;
}

export function printUniversalDocument(
  docData: UniversalExportDocument,
  options: UniversalExportOptions = {}
): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  if (activePrintCleanup) {
    activePrintCleanup();
    activePrintCleanup = null;
  }

  const { markup, orientation, title } = buildPrintableBodyMarkup(docData, options);
  const styleEl = injectUniversalPrintStyles(orientation);

  // Dedicated white A4 print portal (visible only during @media print)
  const printRoot = document.createElement('div');
  printRoot.id = 'sportpro-universal-print-root';
  printRoot.innerHTML = markup;
  document.body.appendChild(printRoot);

  // Interactive white A4 preview overlay (guarantees instant visible feedback even if iframe blocks print)
  const overlay = document.createElement('div');
  overlay.id = 'sportpro-universal-print-overlay';
  overlay.className = 'no-print';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', `Vista de impresión: ${title}`);

  const toolbar = document.createElement('div');
  toolbar.className = 'sp-uprint-toolbar';

  const info = document.createElement('div');
  const titleEl = document.createElement('div');
  titleEl.className = 'sp-uprint-toolbar-title';
  titleEl.textContent = options.blankTemplate ? `Plantilla para imprimir · ${title}` : `Vista de impresión · ${title}`;
  const hintEl = document.createElement('div');
  hintEl.className = 'sp-uprint-toolbar-hint';
  hintEl.textContent = 'Si el cuadro de impresión no se abre automáticamente, pulsa «Imprimir» o «Descargar PDF».';
  info.appendChild(titleEl);
  info.appendChild(hintEl);

  const actions = document.createElement('div');
  actions.className = 'sp-uprint-toolbar-actions';

  const printBtn = document.createElement('button');
  printBtn.type = 'button';
  printBtn.className = 'sp-uprint-btn sp-uprint-btn-primary';
  printBtn.textContent = 'Imprimir ahora';

  const pdfBtn = document.createElement('button');
  pdfBtn.type = 'button';
  pdfBtn.className = 'sp-uprint-btn sp-uprint-btn-pdf';
  pdfBtn.textContent = 'Descargar PDF';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'sp-uprint-btn';
  closeBtn.textContent = 'Cerrar';

  actions.appendChild(printBtn);
  actions.appendChild(pdfBtn);
  actions.appendChild(closeBtn);
  toolbar.appendChild(info);
  toolbar.appendChild(actions);

  const scroll = document.createElement('div');
  scroll.className = 'sp-uprint-scroll';
  const paper = document.createElement('div');
  paper.className = 'sp-uprint-paper';
  paper.innerHTML = markup;
  scroll.appendChild(paper);

  overlay.appendChild(toolbar);
  overlay.appendChild(scroll);
  document.body.appendChild(overlay);

  let cleaned = false;
  const triggerNativePrint = () => {
    document.body.classList.add('sp-universal-print-active');
    const removePrintClass = () => {
      document.body.classList.remove('sp-universal-print-active');
      window.removeEventListener('afterprint', removePrintClass);
    };
    window.addEventListener('afterprint', removePrintClass);
    try {
      window.focus();
      window.print();
    } catch {
      hintEl.textContent = 'Este navegador bloqueó la impresión directa. Usa «Descargar PDF».';
    }
    window.setTimeout(removePrintClass, 60000);
  };

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    document.body.classList.remove('sp-universal-print-active');
    document.removeEventListener('keydown', onKeyDown);
    if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    if (printRoot.parentNode) printRoot.parentNode.removeChild(printRoot);
    if (styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
    if (activePrintCleanup === cleanup) activePrintCleanup = null;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') cleanup();
  };

  printBtn.addEventListener('click', triggerNativePrint);
  pdfBtn.addEventListener('click', () => {
    pdfBtn.disabled = true;
    pdfBtn.textContent = 'Generando PDF...';
    void exportUniversalPDF(docData, options)
      .then(() => {
        pdfBtn.textContent = 'PDF descargado';
        window.setTimeout(() => {
          pdfBtn.textContent = 'Descargar PDF';
          pdfBtn.disabled = false;
        }, 1800);
      })
      .catch(() => {
        pdfBtn.textContent = 'Reintentar PDF';
        pdfBtn.disabled = false;
      });
  });
  closeBtn.addEventListener('click', cleanup);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay || e.target === scroll) cleanup();
  });
  document.addEventListener('keydown', onKeyDown);
  activePrintCleanup = cleanup;

  // Trigger native print synchronously within the user's click gesture
  triggerNativePrint();
}

/** Convenience dispatcher used by UniversalExportButton */
export async function executeUniversalExport(
  format: UniversalExportFormat,
  docData: UniversalExportDocument,
  options: UniversalExportOptions = {}
): Promise<void> {
  if (format === 'pdf') return exportUniversalPDF(docData, options);
  if (format === 'docx') return exportUniversalDOCX(docData, options);
  if (format === 'xlsx') return exportUniversalXLSX(docData, options);
  if (format === 'csv') return exportUniversalCSV(docData, options);
  if (format === 'json') return exportUniversalJSON(docData);
  return printUniversalDocument(docData, options);
}
