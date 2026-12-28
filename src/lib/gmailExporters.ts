import { jsPDF } from 'jspdf';
import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';

export interface GmailDocumentExportData {
  instName: string;
  instInitials: string;
  fromName: string;
  fromEmail: string;
  to: string;
  cc?: string;
  subject: string;
  body: string;
  dateLabel?: string;
  templateName?: string;
  attachmentNames?: string[];
  badgeLabel?: string;
}

function sanitizeFilename(raw: string): string {
  const cleaned = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  return cleaned || 'correo_institucional';
}

function escapeHtml(text: string): string {
  return text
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
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Descarga el correo o plantilla en formato PDF A4 con membrete oficial institucional.
 */
export function exportGmailDocumentPdf(data: GmailDocumentExportData): void {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 18;
  const contentW = pageW - margin * 2;
  const dateStr =
    data.dateLabel ||
    new Date().toLocaleString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  // Institutional blue letterhead banner
  pdf.setFillColor(11, 87, 208);
  pdf.roundedRect(margin, margin, contentW, 20, 3, 3, 'F');

  // Initials square
  pdf.setFillColor(46, 114, 224);
  pdf.roundedRect(margin + 4, margin + 4, 12, 12, 2, 2, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.text(data.instInitials.slice(0, 3).toUpperCase(), margin + 10, margin + 11.5, {
    align: 'center',
  });

  // Institution name
  pdf.setFontSize(12);
  pdf.text(data.instName.toUpperCase().slice(0, 48), margin + 20, margin + 11.8);

  // Official tag
  pdf.setFontSize(8.5);
  pdf.text((data.badgeLabel || 'OFICIAL').toUpperCase(), margin + contentW - 5, margin + 11.5, {
    align: 'right',
  });

  let y = margin + 29;

  // Metadata rows
  const metaRows: [string, string][] = [
    ['De:', `${data.fromName} <${data.fromEmail}>`],
    ['Para:', data.to || 'destinatario@correo.com'],
    ...(data.cc ? [['Cc:', data.cc] as [string, string]] : []),
    ['Fecha:', dateStr],
    ['Asunto:', data.subject || '(Sin asunto)'],
  ];

  for (const [label, value] of metaRows) {
    const isSubject = label === 'Asunto:';
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.5);
    pdf.setTextColor(100, 116, 139);
    pdf.text(label, margin, y);

    pdf.setFont('helvetica', isSubject ? 'bold' : 'normal');
    pdf.setTextColor(isSubject ? 11 : 30, isSubject ? 87 : 41, isSubject ? 208 : 59);
    const wrapped = pdf.splitTextToSize(value, contentW - 18) as string[];
    pdf.text(wrapped, margin + 18, y);
    y += Math.max(6, wrapped.length * 4.8 + 1.5);
  }

  // Divider line
  y += 2;
  pdf.setDrawColor(226, 232, 240);
  pdf.setLineWidth(0.4);
  pdf.line(margin, y, margin + contentW, y);
  y += 9;

  // Body paragraphs (multi-page aware)
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10.5);
  pdf.setTextColor(51, 65, 85);

  const rawBody = (data.body || '(Sin contenido)').replace(/\r\n/g, '\n');
  const lines = pdf.splitTextToSize(rawBody, contentW) as string[];
  const lineHeight = 5.4;

  for (const line of lines) {
    if (y > pageH - margin - 14) {
      pdf.addPage();
      y = margin + 4;
    }
    pdf.text(line, margin, y);
    y += lineHeight;
  }

  // Attachments list
  if (data.attachmentNames && data.attachmentNames.length > 0) {
    if (y > pageH - margin - 24) {
      pdf.addPage();
      y = margin + 4;
    }
    y += 6;
    pdf.setDrawColor(226, 232, 240);
    pdf.line(margin, y, margin + contentW, y);
    y += 7;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.5);
    pdf.setTextColor(71, 85, 105);
    pdf.text(`Adjuntos (${data.attachmentNames.length}):`, margin, y);
    y += 5.5;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    for (const name of data.attachmentNames) {
      if (y > pageH - margin - 12) {
        pdf.addPage();
        y = margin + 4;
      }
      pdf.text(`• ${name}`, margin + 2, y);
      y += 4.8;
    }
  }

  // Footer
  const totalPages = pdf.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    pdf.setPage(p);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(148, 163, 184);
    pdf.text(
      `${data.instName}${data.templateName ? ` · ${data.templateName}` : ''} · Página ${p} de ${totalPages}`,
      pageW / 2,
      pageH - 10,
      { align: 'center' }
    );
  }

  pdf.save(`${sanitizeFilename(data.subject || 'correo_institucional')}.pdf`);
}

/**
 * Descarga el correo o plantilla en formato Microsoft Word (.docx) con membrete oficial.
 */
export async function exportGmailDocumentWord(data: GmailDocumentExportData): Promise<void> {
  const dateStr =
    data.dateLabel ||
    new Date().toLocaleString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const bannerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: '0B57D0' },
            margins: { top: 180, bottom: 180, left: 220, right: 220 },
            borders: {
              top: { style: BorderStyle.NONE, size: 0, color: '0B57D0' },
              bottom: { style: BorderStyle.NONE, size: 0, color: '0B57D0' },
              left: { style: BorderStyle.NONE, size: 0, color: '0B57D0' },
              right: { style: BorderStyle.NONE, size: 0, color: '0B57D0' },
            },
            children: [
              new Paragraph({
                spacing: { after: 0 },
                children: [
                  new TextRun({
                    text: `[${data.instInitials.slice(0, 3).toUpperCase()}]  ${data.instName.toUpperCase()}`,
                    bold: true,
                    color: 'FFFFFF',
                    size: 24,
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: '0B57D0' },
            width: { size: 22, type: WidthType.PERCENTAGE },
            margins: { top: 180, bottom: 180, left: 100, right: 220 },
            borders: {
              top: { style: BorderStyle.NONE, size: 0, color: '0B57D0' },
              bottom: { style: BorderStyle.NONE, size: 0, color: '0B57D0' },
              left: { style: BorderStyle.NONE, size: 0, color: '0B57D0' },
              right: { style: BorderStyle.NONE, size: 0, color: '0B57D0' },
            },
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { after: 0 },
                children: [
                  new TextRun({
                    text: (data.badgeLabel || 'OFICIAL').toUpperCase(),
                    bold: true,
                    color: 'DCE8FF',
                    size: 18,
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

  const metaLine = (label: string, value: string, highlight = false) =>
    new Paragraph({
      spacing: { after: 90 },
      children: [
        new TextRun({
          text: `${label}  `,
          bold: true,
          color: '64748B',
          size: 20,
          font: 'Calibri',
        }),
        new TextRun({
          text: value,
          bold: highlight,
          color: highlight ? '0B57D0' : '1E293B',
          size: highlight ? 22 : 20,
          font: 'Calibri',
        }),
      ],
    });

  const bodyParagraphs = (data.body || '(Sin contenido)')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map(
      (line) =>
        new Paragraph({
          spacing: { after: line.trim() === '' ? 120 : 80, line: 300 },
          children: [
            new TextRun({
              text: line,
              color: '334155',
              size: 22,
              font: 'Calibri',
            }),
          ],
        })
    );

  const children: (Paragraph | Table)[] = [
    bannerTable,
    new Paragraph({ spacing: { after: 180 }, children: [] }),
    metaLine('De:', `${data.fromName} <${data.fromEmail}>`),
    metaLine('Para:', data.to || 'destinatario@correo.com'),
    ...(data.cc ? [metaLine('Cc:', data.cc)] : []),
    metaLine('Fecha:', dateStr),
    metaLine('Asunto:', data.subject || '(Sin asunto)', true),
    new Paragraph({
      spacing: { before: 120, after: 180 },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
      },
      children: [],
    }),
    ...bodyParagraphs,
  ];

  if (data.attachmentNames && data.attachmentNames.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_3,
        spacing: { before: 240, after: 100 },
        children: [
          new TextRun({
            text: `Archivos adjuntos (${data.attachmentNames.length})`,
            bold: true,
            color: '334155',
            size: 20,
            font: 'Calibri',
          }),
        ],
      })
    );
    for (const name of data.attachmentNames) {
      children.push(
        new Paragraph({
          spacing: { after: 60 },
          children: [
            new TextRun({
              text: `• ${name}`,
              color: '475569',
              size: 20,
              font: 'Calibri',
            }),
          ],
        })
      );
    }
  }

  children.push(
    new Paragraph({
      spacing: { before: 360 },
      border: {
        top: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
      },
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: `${data.instName}${data.templateName ? ` · ${data.templateName}` : ''} · Documento generado desde Correo Institucional`,
          color: '94A3B8',
          size: 16,
          font: 'Calibri',
        }),
      ],
    })
  );

  const doc = new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerBlobDownload(blob, `${sanitizeFilename(data.subject || 'correo_institucional')}.docx`);
}

/**
 * Imprime exclusivamente el correo con membrete oficial usando un iframe temporal
 * (sin window.open, compatible con iframe y PWA).
 */
export function printGmailDocument(data: GmailDocumentExportData): void {
  if (typeof document === 'undefined') return;
  const dateStr =
    data.dateLabel ||
    new Date().toLocaleString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const safeBody = escapeHtml(data.body || '(Sin contenido)').replace(/\n/g, '<br/>');
  const attachmentsHtml =
    data.attachmentNames && data.attachmentNames.length > 0
      ? `<div style="margin-top:20px;padding-top:12px;border-top:1px solid #e2e8f0;font-size:12px;color:#475569;">
           <strong>Adjuntos (${data.attachmentNames.length}):</strong>
           <ul style="margin:6px 0 0 18px;padding:0;">
             ${data.attachmentNames.map((n) => `<li>${escapeHtml(n)}</li>`).join('')}
           </ul>
         </div>`
      : '';

  const html = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(data.subject || 'Correo Oficial')}</title>
    <style>
      @page { margin: 18mm; }
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #1e293b; margin: 0; padding: 0; }
      .banner { background: #0B57D0; color: #fff; padding: 16px 20px; border-radius: 10px; display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
      .banner-left { display: flex; align-items: center; gap: 12px; font-weight: 700; font-size: 15px; letter-spacing: 0.04em; text-transform: uppercase; }
      .badge-init { width: 34px; height: 34px; border-radius: 8px; background: rgba(255,255,255,0.2); display: flex; align-items: center; justify-content: center; font-size: 12px; }
      .banner-tag { font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; opacity: 0.92; }
      .meta { font-size: 12.5px; padding-bottom: 14px; border-bottom: 1px solid #e2e8f0; margin-bottom: 20px; }
      .meta-row { display: flex; gap: 10px; margin-bottom: 5px; }
      .meta-label { width: 58px; color: #64748b; font-weight: 600; flex-shrink: 0; }
      .subject { color: #0B57D0; font-weight: 700; }
      .content { font-size: 13.5px; line-height: 1.65; color: #334155; }
      .footer { margin-top: 32px; padding-top: 10px; border-top: 1px solid #e2e8f0; font-size: 10.5px; color: #94a3b8; text-align: center; }
    </style>
  </head>
  <body>
    <div class="banner">
      <div class="banner-left">
        <div class="badge-init">${escapeHtml(data.instInitials.slice(0, 3).toUpperCase())}</div>
        <span>${escapeHtml(data.instName)}</span>
      </div>
      <span class="banner-tag">${escapeHtml(data.badgeLabel || 'OFICIAL')}</span>
    </div>
    <div class="meta">
      <div class="meta-row"><span class="meta-label">De:</span><span><strong>${escapeHtml(data.fromName)}</strong> &lt;${escapeHtml(data.fromEmail)}&gt;</span></div>
      <div class="meta-row"><span class="meta-label">Para:</span><span>${escapeHtml(data.to || 'destinatario@correo.com')}</span></div>
      ${data.cc ? `<div class="meta-row"><span class="meta-label">Cc:</span><span>${escapeHtml(data.cc)}</span></div>` : ''}
      <div class="meta-row"><span class="meta-label">Fecha:</span><span>${escapeHtml(dateStr)}</span></div>
      <div class="meta-row"><span class="meta-label">Asunto:</span><span class="subject">${escapeHtml(data.subject || '(Sin asunto)')}</span></div>
    </div>
    <div class="content">${safeBody}</div>
    ${attachmentsHtml}
    <div class="footer">${escapeHtml(data.instName)}${data.templateName ? ` · ${escapeHtml(data.templateName)}` : ''}</div>
  </body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const win = iframe.contentWindow;
  if (!win) {
    document.body.removeChild(iframe);
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();

  const runPrint = () => {
    try {
      win.focus();
      win.print();
    } finally {
      window.setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1500);
    }
  };

  window.setTimeout(runPrint, 250);
}
