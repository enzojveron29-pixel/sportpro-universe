import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Institution } from '../types/sportpro';
import {
  EnrollmentRecord,
  calculateAgeAtDateISO,
  calculateEnrollmentTotals,
} from './enrollmentUtils';
import {
  EnrollmentDocumentTemplate,
  normalizeEnrollmentAuthorizations,
  resolveInstitutionDocumentIdentity,
} from './enrollmentDocumentsStore';

export interface GeneratedPdfResult {
  blob: Blob;
  pdfBase64: string;
  fileName: string;
  totalPages: number;
}

interface LoadedImageAsset {
  dataUrl: string;
  format: 'PNG' | 'JPEG';
  width: number;
  height: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return Number.isNaN(r) ? [28, 25, 23] : [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return Number.isNaN(r) ? [28, 25, 23] : [r, g, b];
  }
  return [28, 25, 23];
}

function formatDateDisplay(iso?: string): string {
  if (!iso) return '—';
  const clean = iso.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return iso;
}

function formatDateTimeDisplay(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return formatDateDisplay(iso);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(
    d.getMinutes()
  ).padStart(2, '0')}`;
}

async function loadImageWithAspect(src?: string): Promise<LoadedImageAsset | null> {
  if (!src || !src.trim()) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || 200;
        const h = img.naturalHeight || 200;
        const canvas = document.createElement('canvas');
        const maxSide = 900;
        const scale = Math.min(1, maxSide / Math.max(w, h));
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const isPng = src.includes('png') || src.startsWith('data:image/png');
        const dataUrl = canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', 0.92);
        resolve({
          dataUrl,
          format: isPng ? 'PNG' : 'JPEG',
          width: canvas.width,
          height: canvas.height,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function fitInBox(
  naturalW: number,
  naturalH: number,
  maxW: number,
  maxH: number
): { w: number; h: number } {
  const ratio = naturalW / Math.max(1, naturalH);
  let w = maxW;
  let h = w / ratio;
  if (h > maxH) {
    h = maxH;
    w = h * ratio;
  }
  return { w, h };
}

function finalizePdfResult(
  doc: jsPDF,
  fileName: string,
  footerInstitutionName: string,
  footerRightCode: string
): GeneratedPdfResult {
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(214, 211, 209);
    doc.setLineWidth(0.2);
    doc.line(12, 285, 198, 285);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(87, 83, 78);
    doc.text(`${footerInstitutionName} · ${footerRightCode}`, 12, 289.5);
    if (totalPages > 1) {
      doc.text(`Página ${i} de ${totalPages}`, 198, 289.5, { align: 'right' });
    } else {
      doc.text('Documento A4 Oficial', 198, 289.5, { align: 'right' });
    }
  }
  const blob = doc.output('blob');
  const dataUri = doc.output('datauristring');
  const pdfBase64 = dataUri.includes(',') ? dataUri.split(',')[1] : dataUri;
  return {
    blob,
    pdfBase64,
    fileName,
    totalPages,
  };
}

function ensureSpace(doc: jsPDF, currentY: number, neededMm: number): number {
  if (currentY + neededMm > 279) {
    doc.addPage();
    return 14;
  }
  return currentY;
}

function drawSectionBanner(
  doc: jsPDF,
  y: number,
  title: string,
  accentRgb: [number, number, number],
  badgeText?: string
): number {
  const nextY = ensureSpace(doc, y, 16);
  doc.setFillColor(245, 245, 244);
  doc.setDrawColor(214, 211, 209);
  doc.setLineWidth(0.25);
  doc.rect(12, nextY, 186, 6.8, 'FD');
  doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
  doc.rect(12, nextY, 1.8, 6.8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(28, 25, 23);
  doc.text(title.toUpperCase(), 16, nextY + 4.6);
  if (badgeText) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
    doc.text(badgeText, 195.5, nextY + 4.6, { align: 'right' });
  }
  return nextY + 8.5;
}

function drawKvGrid(
  doc: jsPDF,
  startY: number,
  pairs: Array<[string, string]>
): number {
  const rows: string[][] = [];
  for (let i = 0; i < pairs.length; i += 2) {
    const left = pairs[i];
    const right = pairs[i + 1];
    rows.push([
      `${left[0]}:`,
      left[1] || '—',
      right ? `${right[0]}:` : '',
      right ? right[1] || '—' : '',
    ]);
  }
  if (rows.length === 0) return startY;

  autoTable(doc, {
    startY,
    margin: { left: 12, right: 12, bottom: 16 },
    theme: 'grid',
    showHead: false,
    body: rows,
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: { top: 1.8, right: 2.2, bottom: 1.8, left: 2.2 },
      lineColor: [214, 211, 209],
      lineWidth: 0.2,
      textColor: [28, 25, 23],
      valign: 'middle',
      overflow: 'linebreak',
    },
    columnStyles: {
      0: { cellWidth: 34, fontStyle: 'bold', fillColor: [250, 250, 249], textColor: [68, 64, 60] },
      1: { cellWidth: 59 },
      2: { cellWidth: 34, fontStyle: 'bold', fillColor: [250, 250, 249], textColor: [68, 64, 60] },
      3: { cellWidth: 59 },
    },
  });

  const lastY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY;
  return (lastY || startY) + 3.5;
}

async function drawOfficialHeader(params: {
  doc: jsPDF;
  institution: Institution;
  template: EnrollmentDocumentTemplate;
  legajoOrDocNumber: string;
  emissionDateISO: string;
  athletePhotoUrl?: string;
  isBlank: boolean;
}): Promise<number> {
  const { doc, institution, template, legajoOrDocNumber, emissionDateISO, athletePhotoUrl, isBlank } =
    params;
  const identity = resolveInstitutionDocumentIdentity(institution, template);
  const accentRgb = hexToRgb(identity.primaryColor);
  const logoAsset = identity.logoUrl ? await loadImageWithAspect(identity.logoUrl) : null;
  const photoAsset =
    template.showAthletePhoto && !isBlank && athletePhotoUrl
      ? await loadImageWithAspect(athletePhotoUrl)
      : null;

  const showRightPhotoBox =
    template.showAthletePhoto && (Boolean(photoAsset) || template.keepEmptyPhotoBox || isBlank);

  const headerTop = 11;
  // Top accent rule
  doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
  doc.rect(12, headerTop, 186, 1.3, 'F');

  const contentTop = headerTop + 4;
  // Left Logo OR Typographic Institutional Initials Block (never inventing a crest graphic)
  const leftReserveW = logoAsset ? 23 : 20;
  if (logoAsset) {
    const fitted = fitInBox(logoAsset.width, logoAsset.height, 20, 20);
    const offsetY = contentTop + (20 - fitted.h) / 2;
    doc.addImage(logoAsset.dataUrl, logoAsset.format, 12, offsetY, fitted.w, fitted.h);
  } else {
    doc.setDrawColor(accentRgb[0], accentRgb[1], accentRgb[2]);
    doc.setLineWidth(0.5);
    doc.rect(12, contentTop, 17, 17);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
    doc.text(identity.crestInitials, 20.5, contentTop + 10.2, { align: 'center' });
  }

  // Right photo box
  const photoBoxW = 24;
  const photoBoxH = 27;
  const photoBoxX = 198 - photoBoxW;
  if (showRightPhotoBox) {
    doc.setDrawColor(168, 162, 158);
    doc.setLineWidth(0.3);
    doc.rect(photoBoxX, contentTop, photoBoxW, photoBoxH);
    if (photoAsset) {
      const fitted = fitInBox(photoAsset.width, photoAsset.height, photoBoxW - 1.5, photoBoxH - 1.5);
      const px = photoBoxX + (photoBoxW - fitted.w) / 2;
      const py = contentTop + (photoBoxH - fitted.h) / 2;
      doc.addImage(photoAsset.dataUrl, photoAsset.format, px, py, fitted.w, fitted.h);
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(120, 113, 108);
      doc.text('FOTO 4x4', photoBoxX + photoBoxW / 2, contentTop + 12.5, { align: 'center' });
      doc.text('CARNET', photoBoxX + photoBoxW / 2, contentTop + 16, { align: 'center' });
    }
  }

  // Center institutional block
  const centerLeft = 12 + leftReserveW;
  const centerRight = showRightPhotoBox ? photoBoxX - 4 : 198;
  const centerWidth = centerRight - centerLeft;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(28, 25, 23);
  doc.text(identity.fullName.toUpperCase(), centerLeft, contentTop + 4.2, {
    maxWidth: centerWidth,
  });

  let curY = contentTop + 8.5;
  if (identity.commercialName || identity.institutionType) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(68, 64, 60);
    const subParts = [identity.commercialName, identity.institutionType].filter(Boolean).join(' · ');
    doc.text(subParts, centerLeft, curY, { maxWidth: centerWidth });
    curY += 3.8;
  }

  const contactLine1 = [
    identity.address,
    identity.city,
    identity.phone ? `Tel: ${identity.phone}` : '',
    identity.email,
  ]
    .filter(Boolean)
    .join(' · ');
  if (contactLine1) {
    doc.setFontSize(7.2);
    doc.setTextColor(87, 83, 78);
    const wrapped = doc.splitTextToSize(contactLine1, centerWidth);
    doc.text(wrapped.slice(0, 2), centerLeft, curY);
    curY += wrapped.slice(0, 2).length * 3.1;
  }

  const contactLine2 = [identity.taxId, identity.additionalContactInfo, template.extraHeaderNote]
    .filter(Boolean)
    .join(' · ');
  if (contactLine2) {
    doc.setFontSize(6.9);
    doc.setTextColor(100, 116, 139);
    const wrapped2 = doc.splitTextToSize(contactLine2, centerWidth);
    doc.text(wrapped2.slice(0, 2), centerLeft, curY);
    curY += wrapped2.slice(0, 2).length * 3;
  }

  // Title + Document Meta Strip
  const titleBarY = Math.max(contentTop + (showRightPhotoBox ? photoBoxH + 2 : 21), curY + 2);
  doc.setFillColor(28, 25, 23);
  doc.rect(12, titleBarY, 186, 10.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(255, 255, 255);
  doc.text(template.documentTitle || 'FICHA DE INSCRIPCIÓN', 16, titleBarY + 5.3);
  if (template.documentSubtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(214, 211, 209);
    doc.text(template.documentSubtitle, 16, titleBarY + 8.9);
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text(`N° ${legajoOrDocNumber}`, 194, titleBarY + 4.8, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.text(`Fecha de emisión: ${formatDateDisplay(emissionDateISO)}`, 194, titleBarY + 8.7, {
    align: 'right',
  });

  return titleBarY + 13.5;
}

export async function buildEnrollmentSheetPdf(params: {
  record: EnrollmentRecord;
  institution: Institution;
  template: EnrollmentDocumentTemplate;
  recipientMode: 'administrativa' | 'publica';
  emissionDateISO?: string;
}): Promise<GeneratedPdfResult> {
  const { record, institution, template, recipientMode } = params;
  const emissionISO = params.emissionDateISO || new Date().toISOString().slice(0, 10);
  const identity = resolveInstitutionDocumentIdentity(institution, template);
  const accentRgb = hexToRgb(identity.primaryColor);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  let y = await drawOfficialHeader({
    doc,
    institution,
    template,
    legajoOrDocNumber: record.legajoCode,
    emissionDateISO: emissionISO,
    athletePhotoUrl: record.profileMedia?.kind !== 'video' ? record.profileMedia?.dataUrl : undefined,
    isBlank: false,
  });

  // 1. TIPO DE INSCRIPCIÓN
  if (template.showEnrollmentType) {
    const enrollType = record.enrollmentType || 'Nueva inscripción';
    const isNew = enrollType === 'Nueva inscripción';
    const enrollDate = record.enrollmentDateISO || record.createdAtISO;
    y = drawSectionBanner(doc, y, 'Tipo de Inscripción', accentRgb);
    y = drawKvGrid(doc, y, [
      [
        'Modalidad',
        `[${isNew ? 'X' : ' '}] Nueva inscripción     [${!isNew ? 'X' : ' '}] Renovación`,
      ],
      ['Fecha de inscripción', formatDateDisplay(enrollDate)],
      ['Sede / Sucursal', record.sedeName || institution.branches?.[0]?.name || 'Sede Principal'],
      ['Código QR Legajo', record.smartQrCode],
    ]);
  }

  // 2. DATOS PERSONALES
  if (template.showPersonalData) {
    const ageAtEmission = calculateAgeAtDateISO(record.birthDateISO, emissionISO);
    const vf = template.visiblePersonalFields;
    const personalPairs: Array<[string, string]> = [];
    personalPairs.push(['Nombre y apellidos', record.fullName]);
    if (vf.dni) personalPairs.push(['DNI / Pasaporte', record.dni]);
    if (vf.category) personalPairs.push(['Categoría', record.category]);
    if (vf.nationality) personalPairs.push(['Nacionalidad', record.nationality || 'Argentina']);
    if (vf.birthDateAndAge) {
      personalPairs.push([
        'Fecha nac. / Edad',
        `${formatDateDisplay(record.birthDateISO)} (${ageAtEmission} años a fecha de emisión)`,
      ]);
    }
    if (vf.gender) personalPairs.push(['Género', record.gender]);
    if (vf.locality) personalPairs.push(['Localidad', record.locality || 'No informada']);
    if (vf.phone) personalPairs.push(['Teléfono', record.phone]);
    if (vf.email) personalPairs.push(['Correo electrónico', record.email]);
    if (vf.address) personalPairs.push(['Domicilio', record.address]);

    // Custom personal fields from template
    template.customFields
      .filter((cf) => cf.section === 'personal')
      .forEach((cf) => {
        const val = record.extraFields?.[cf.id] ?? record.extraFields?.[cf.label];
        if (val !== undefined && val !== '') {
          personalPairs.push([
            cf.label,
            typeof val === 'boolean' ? (val ? 'Sí' : 'No') : String(val),
          ]);
        }
      });

    y = drawSectionBanner(doc, y, 'Datos Personales del Inscripto', accentRgb);
    y = drawKvGrid(doc, y, personalPairs);
  }

  // 3. DATOS FAMILIARES Y RESPONSABLES
  if (template.showFamilyData && (record.isMinor || record.tutorName.trim())) {
    const badge = record.isMinor ? 'MENOR DE EDAD — RESPONSABLE OBLIGATORIO' : 'CONTACTO FAMILIAR';
    y = drawSectionBanner(doc, y, 'Datos Familiares y Responsables', accentRgb, badge);
    const familyPairs: Array<[string, string]> = [
      ['Madre / Padre / Tutor', record.tutorName || 'Pendiente de registro'],
      ['Vínculo', record.tutorRelation || 'Responsable Legal'],
      ['DNI responsable', record.tutorDni || '—'],
      ['Teléfono responsable', record.tutorPhone || '—'],
      ['Correo electrónico', record.tutorEmail || '—'],
      [
        'Domicilio y N°',
        [record.tutorAddress || record.address, record.tutorAddressNumber]
          .filter(Boolean)
          .join(' N° '),
      ],
      [
        'Contacto emergencia',
        `${record.emergencyContactName || '—'} (${record.emergencyContactPhone || '—'})`,
      ],
    ];
    if (record.tutorExtraContact) {
      familyPairs.push(['Contacto adicional', record.tutorExtraContact]);
    }
    template.customFields
      .filter((cf) => cf.section === 'family')
      .forEach((cf) => {
        const val = record.extraFields?.[cf.id] ?? record.extraFields?.[cf.label];
        if (val !== undefined && val !== '') {
          familyPairs.push([
            cf.label,
            typeof val === 'boolean' ? (val ? 'Sí' : 'No') : String(val),
          ]);
        }
      });
    y = drawKvGrid(doc, y, familyPairs);
  }

  // 4. DATOS DEPORTIVOS O DEL GIMNASIO
  if (template.showSportsData) {
    const sf = template.visibleSportsFields;
    const sportPairs: Array<[string, string]> = [];
    if (sf.discipline) sportPairs.push(['Disciplina / Área', record.discipline]);
    if (sf.activity) sportPairs.push(['Actividad', record.activity || record.discipline]);
    if (sf.teamAndGroup) {
      sportPairs.push([
        'Equipo / Grupo',
        [record.team, record.groupName].filter(Boolean).join(' · ') || 'Asignación general',
      ]);
    }
    if (sf.coachName) sportPairs.push(['Profesor / Entrenador', record.coachName || 'Staff de área']);
    if (sf.shiftAndSchedule) {
      sportPairs.push([
        'Turno y Horario',
        [record.shift, record.schedule].filter(Boolean).join(' · ') || 'Según grilla vigente',
      ]);
    }
    if (sf.planContracted) {
      sportPairs.push(['Plan contratado', `${record.planName} (${record.billingCycle})`]);
    }
    if (sf.startDate) {
      sportPairs.push([
        'Fecha de inicio',
        formatDateDisplay(record.startDateISO || record.enrollmentDateISO || record.createdAtISO),
      ]);
    }
    if (sf.sede) sportPairs.push(['Sede', record.sedeName || 'Sede Principal']);
    if (sf.dorsalAndLocker) {
      sportPairs.push([
        'Dorsal / Locker',
        `Dorsal: ${record.jerseyNumber || '—'} · Locker: ${record.lockerCode || '—'}`,
      ]);
    }
    if (sf.shirtSize) sportPairs.push(['Talle indumentaria', record.shirtSize]);
    if (sf.previousClub && record.previousClub) {
      sportPairs.push(['Club / Inst. anterior', record.previousClub]);
    }
    if (sf.additionalInfo && (record.additionalInfo || record.notes)) {
      sportPairs.push([
        'Información adicional',
        record.additionalInfo || record.notes || '—',
      ]);
    }

    // Dynamic adaptive custom fields already saved on record.extraFields
    if (record.extraFields) {
      Object.entries(record.extraFields).forEach(([k, v]) => {
        if (v !== '' && v !== undefined) {
          sportPairs.push([
            k.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase()),
            typeof v === 'boolean' ? (v ? 'Sí' : 'No') : String(v),
          ]);
        }
      });
    }

    const sectionTitle =
      template.layoutProfile === 'Gimnasio'
        ? 'Datos de Membresía y Entrenamiento'
        : template.layoutProfile === 'Academia'
        ? 'Datos Académicos y de Entrenamiento'
        : 'Datos Deportivos y Asignación';
    y = drawSectionBanner(doc, y, sectionTitle, accentRgb);
    y = drawKvGrid(doc, y, sportPairs);
  }

  // 5. FICHA MÉDICA Y APTITUD FÍSICA
  if (template.showMedicalData) {
    y = drawSectionBanner(doc, y, 'Salud Preventiva y Apto Físico', accentRgb);
    y = drawKvGrid(doc, y, [
      ['Apto médico', record.medicalClearanceStatus],
      ['Vencimiento apto', formatDateDisplay(record.medicalExpiryISO)],
      ['Grupo sanguíneo', record.bloodType],
      ['Obra social / Prepaga', record.medicalInsurance || 'No declarada'],
      ['Alergias / Pautas', record.allergiesOrNotes || 'Sin alergias declaradas'],
      [
        'Emergencia 24h',
        `${record.emergencyContactName || '—'} (${record.emergencyContactPhone || '—'})`,
      ],
    ]);
  }

  // 6. AUTORIZACIONES Y DECLARACIONES
  if (template.showAuthorizations) {
    const authNorm = normalizeEnrollmentAuthorizations(record, template);
    y = drawSectionBanner(
      doc,
      y,
      'Autorizaciones y Declaraciones',
      accentRgb,
      `Versión legal: ${authNorm.legalDocVersion}`
    );

    const authRows: Array<[string, string, string]> = [
      ['Política de privacidad', authNorm.privacyPolicy, template.privacyText],
      ['Tratamiento de datos', authNorm.dataProcessing, template.dataProcessingText],
      ['Reglamento institucional', authNorm.institutionalRegulation, template.regulationText],
      ['Participación en actividades', authNorm.participation, template.participationText],
      ['Fotografías y videos', authNorm.photoVideo, template.photoVideoText],
    ];
    authNorm.customAuthorizations.forEach((ca) => {
      const def = template.customAuthorizations.find((x) => x.id === ca.id);
      authRows.push([ca.label, ca.decision, def?.text || ca.label]);
    });

    autoTable(doc, {
      startY: y,
      margin: { left: 12, right: 12, bottom: 16 },
      theme: 'grid',
      head: [['Cláusula / Autorización', 'Estado', 'Texto Vigente de la Institución']],
      body: authRows.map(([label, decision, text]) => [
        label,
        decision === 'Aceptada'
          ? '[X] ACEPTADA'
          : decision === 'Rechazada'
          ? '[X] RECHAZADA'
          : '[ ] PENDIENTE',
        text,
      ]),
      styles: {
        font: 'helvetica',
        fontSize: 7.4,
        cellPadding: 1.8,
        lineColor: [214, 211, 209],
        lineWidth: 0.2,
        textColor: [28, 25, 23],
      },
      headStyles: {
        fillColor: [245, 245, 244],
        textColor: [28, 25, 23],
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { cellWidth: 40, fontStyle: 'bold' },
        1: { cellWidth: 28, fontStyle: 'bold' },
        2: { cellWidth: 118 },
      },
    });
    const lastY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY;
    y = (lastY || y) + 2;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(68, 64, 60);
    doc.text(
      `Fecha y hora de registro de consentimiento: ${
        authNorm.acceptedAtISO
          ? formatDateTimeDisplay(authNorm.acceptedAtISO)
          : 'Pendiente de confirmación'
      } · Documento legal ${authNorm.legalDocVersion}`,
      12,
      y + 2.5
    );
    y += 5.5;
  }

  // 7. DATOS ADMINISTRATIVOS Y PAGOS (RESPECTING RECIPIENT PERMISSIONS)
  if (recipientMode === 'administrativa' && template.showAdminPayments) {
    const vf = template.visibleAdminFields;
    const feeCalc = calculateEnrollmentTotals(
      record.baseFee,
      record.enrollmentFee,
      record.discountPercent,
      record.billingCycle
    );
    const adminPairs: Array<[string, string]> = [];
    if (vf.entryDate) {
      adminPairs.push([
        'Fecha de ingreso',
        formatDateDisplay(record.enrollmentDateISO || record.createdAtISO),
      ]);
    }
    if (vf.enrollmentStatus) adminPairs.push(['Estado inscripción', record.status]);
    if (vf.paymentStatus) {
      adminPairs.push(['Estado de pago', `${record.firstPaymentStatus} (${record.paymentMethod})`]);
    }
    if (vf.feeAmount) {
      adminPairs.push([
        'Cuota neta / Matrícula',
        `${identity.currency} ${record.finalMonthlyFee.toLocaleString('es-AR')}/mes · Mat. ${identity.currency} ${record.enrollmentFee.toLocaleString('es-AR')}`,
      ]);
    }
    if (vf.amountPaid) {
      const paidAmt =
        record.amountPaid !== undefined
          ? record.amountPaid
          : record.firstPaymentStatus === 'Pagado'
          ? feeCalc.initialTotalDue
          : 0;
      adminPairs.push([
        'Monto abonado',
        `${identity.currency} ${paidAmt.toLocaleString('es-AR')}`,
      ]);
    }
    if (vf.lastPaymentDate) {
      adminPairs.push([
        'Última fecha de pago',
        record.lastPaymentDateISO
          ? formatDateDisplay(record.lastPaymentDateISO)
          : record.firstPaymentStatus === 'Pagado'
          ? formatDateDisplay(record.createdAtISO)
          : 'Sin pagos registrados',
      ]);
    }
    if (vf.nextDueDate) {
      adminPairs.push([
        'Próximo vencimiento',
        formatDateDisplay(record.nextDueDateISO || record.medicalExpiryISO),
      ]);
    }
    if (vf.observations && (record.adminNotes || record.notes)) {
      adminPairs.push(['Observaciones admin.', record.adminNotes || record.notes || '—']);
    }

    y = drawSectionBanner(
      doc,
      y,
      'Datos Administrativos y Pagos',
      accentRgb,
      'USO INTERNO ADMINISTRATIVO'
    );
    y = drawKvGrid(doc, y, adminPairs);
  }

  // 8. FIRMAS (REAL CAPTURED SIGNATURE ONLY WHEN PRESENT — NEVER FABRICATED)
  if (template.showSignatures) {
    y = ensureSpace(doc, y, 42);
    y = drawSectionBanner(doc, y, 'Firmas y Conformidad', accentRgb);

    const boxes: Array<{
      title: string;
      sigUrl?: string;
      clarification?: string;
      dni?: string;
    }> = [];

    if (template.includeAthleteSignature) {
      boxes.push({
        title: 'Firma del Deportista / Alumno',
        sigUrl: !record.isMinor ? record.signatureDataUrl : undefined,
        clarification: !record.isMinor ? record.signedByName || record.fullName : record.fullName,
        dni: !record.isMinor ? record.signerDni || record.dni : record.dni,
      });
    }
    if (template.includeTutorSignature && (record.isMinor || record.tutorName.trim())) {
      boxes.push({
        title: 'Firma de Padre / Madre / Tutor',
        sigUrl: record.tutorSignatureDataUrl || (record.isMinor ? record.signatureDataUrl : undefined),
        clarification: record.tutorName || (!record.isMinor ? '' : record.signedByName),
        dni: record.tutorDni,
      });
    }
    if (template.includeInstitutionSignature) {
      boxes.push({
        title: 'Firma Responsable Institucional',
        sigUrl: record.institutionSignatureDataUrl,
        clarification: record.institutionSignerName || '',
        dni: record.institutionSignerDni || '',
      });
    }

    const count = Math.max(1, boxes.length);
    const gap = 4;
    const boxW = (186 - gap * (count - 1)) / count;
    const boxH = 29;

    for (let idx = 0; idx < boxes.length; idx += 1) {
      const bx = 12 + idx * (boxW + gap);
      const item = boxes[idx];
      doc.setDrawColor(168, 162, 158);
      doc.setLineWidth(0.25);
      doc.rect(bx, y, boxW, boxH);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.setTextColor(41, 37, 36);
      doc.text(item.title, bx + 2, y + 4);

      if (item.sigUrl) {
        const sigAsset = await loadImageWithAspect(item.sigUrl);
        if (sigAsset) {
          const fitted = fitInBox(sigAsset.width, sigAsset.height, boxW - 6, 11);
          doc.addImage(sigAsset.dataUrl, sigAsset.format, bx + 3, y + 5.5, fitted.w, fitted.h);
        }
      }

      doc.setDrawColor(120, 113, 108);
      doc.line(bx + 2.5, y + 18, bx + boxW - 2.5, y + 18);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(68, 64, 60);
      doc.text(`Aclaración: ${item.clarification || '______________________'}`, bx + 2.5, y + 22);
      if (template.showSignatureDniAndDate) {
        doc.text(
          `DNI: ${item.dni || '____________'}  Fecha: ${item.sigUrl ? formatDateDisplay(emissionISO) : '___/___/_____'}`,
          bx + 2.5,
          y + 26.2
        );
      }
    }
    y += boxH + 4;
  }

  if (template.footerLegalNote) {
    y = ensureSpace(doc, y, 8);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7);
    doc.setTextColor(87, 83, 78);
    const wrapped = doc.splitTextToSize(template.footerLegalNote, 186);
    doc.text(wrapped, 12, y);
  }

  const safeName = `${record.legajoCode}_${record.fullName}`
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 60);

  return finalizePdfResult(doc, `${safeName}_Ficha.pdf`, identity.fullName, record.legajoCode);
}

export async function buildBlankEnrollmentPdf(params: {
  institution: Institution;
  template: EnrollmentDocumentTemplate;
}): Promise<GeneratedPdfResult> {
  const { institution, template } = params;
  const identity = resolveInstitutionDocumentIdentity(institution, template);
  const accentRgb = hexToRgb(identity.primaryColor);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const todayISO = new Date().toISOString().slice(0, 10);

  let y = await drawOfficialHeader({
    doc,
    institution,
    template,
    legajoOrDocNumber: '________________',
    emissionDateISO: todayISO,
    isBlank: true,
  });

  if (template.showEnrollmentType) {
    y = drawSectionBanner(doc, y, 'Tipo de Inscripción', accentRgb);
    y = drawKvGrid(doc, y, [
      ['Modalidad', '[ ] Nueva inscripción        [ ] Renovación'],
      ['Fecha de inscripción', '____ / ____ / ________'],
      ['Sede / Sucursal', ''],
      ['N° Legajo Interno', ''],
    ]);
  }

  if (template.showPersonalData) {
    const personalPairs: Array<[string, string]> = [
      ['Nombre y apellidos', ''],
      ['DNI / Pasaporte', ''],
      ['Categoría', ''],
      ['Nacionalidad', ''],
      ['Fecha de nacimiento', '____ / ____ / ________      Edad: _____ años'],
      ['Género', '[ ] Masc.   [ ] Fem.   [ ] Otro'],
      ['Localidad', ''],
      ['Teléfono', ''],
      ['Correo electrónico', ''],
      ['Domicilio completo', ''],
    ];
    template.customFields
      .filter((cf) => cf.section === 'personal')
      .forEach((cf) => personalPairs.push([cf.label, '']));
    y = drawSectionBanner(doc, y, 'Datos Personales del Inscripto', accentRgb);
    y = drawKvGrid(doc, y, personalPairs);
  }

  if (template.showFamilyData) {
    y = drawSectionBanner(
      doc,
      y,
      'Datos Familiares y Responsables (Obligatorio Menores)',
      accentRgb
    );
    const familyPairs: Array<[string, string]> = [
      ['Nombre Madre / Padre / Tutor', ''],
      ['Vínculo', ''],
      ['DNI responsable', ''],
      ['Teléfono responsable', ''],
      ['Correo electrónico', ''],
      ['Domicilio y N°', ''],
      ['Contacto emergencia', ''],
      ['Teléfono emergencia 24h', ''],
    ];
    template.customFields
      .filter((cf) => cf.section === 'family')
      .forEach((cf) => familyPairs.push([cf.label, '']));
    y = drawKvGrid(doc, y, familyPairs);
  }

  if (template.showSportsData) {
    const sportPairs: Array<[string, string]> = [
      ['Disciplina / Área', ''],
      ['Actividad', ''],
      ['Equipo / Grupo', ''],
      ['Profesor / Entrenador', ''],
      ['Turno y Horario', ''],
      ['Plan contratado', ''],
      ['Fecha de inicio', '____ / ____ / ________'],
      ['Dorsal / Locker / Talle', 'Dorsal: _____   Locker: _____   Talle: _____'],
      ['Club / Inst. anterior', ''],
      ['Información adicional', ''],
    ];
    template.customFields
      .filter((cf) => cf.section === 'sports')
      .forEach((cf) => sportPairs.push([cf.label, '']));
    y = drawSectionBanner(doc, y, 'Datos Deportivos o del Gimnasio', accentRgb);
    y = drawKvGrid(doc, y, sportPairs);
  }

  if (template.showMedicalData) {
    y = drawSectionBanner(doc, y, 'Salud Preventiva y Apto Físico', accentRgb);
    y = drawKvGrid(doc, y, [
      ['Grupo y Factor Sanguíneo', ''],
      ['Obra Social / Prepaga', ''],
      ['Apto Médico Presentado', '[ ] Sí   [ ] Provisorio   [ ] Pendiente'],
      ['Alergias / Pautas', ''],
    ]);
  }

  if (template.showAuthorizations) {
    y = drawSectionBanner(
      doc,
      y,
      'Autorizaciones y Declaraciones',
      accentRgb,
      `Versión: ${template.legalDocVersion}`
    );
    const authRows: Array<[string, string, string]> = [
      ['Política de privacidad', '[ ] Acepta   [ ] Rechaza', template.privacyText],
      ['Tratamiento de datos', '[ ] Acepta   [ ] Rechaza', template.dataProcessingText],
      ['Reglamento institucional', '[ ] Acepta   [ ] Rechaza', template.regulationText],
      ['Participación en actividades', '[ ] Acepta   [ ] Rechaza', template.participationText],
      ['Fotografías y videos', '[ ] Acepta   [ ] Rechaza', template.photoVideoText],
    ];
    template.customAuthorizations.forEach((ca) => {
      authRows.push([ca.label, '[ ] Acepta   [ ] Rechaza', ca.text]);
    });

    autoTable(doc, {
      startY: y,
      margin: { left: 12, right: 12, bottom: 16 },
      theme: 'grid',
      head: [['Cláusula / Autorización', 'Decisión', 'Texto Institucional Vigente']],
      body: authRows,
      styles: {
        font: 'helvetica',
        fontSize: 7.4,
        cellPadding: 1.8,
        lineColor: [214, 211, 209],
        lineWidth: 0.2,
        textColor: [28, 25, 23],
      },
      headStyles: {
        fillColor: [245, 245, 244],
        textColor: [28, 25, 23],
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { cellWidth: 38, fontStyle: 'bold' },
        1: { cellWidth: 34 },
        2: { cellWidth: 114 },
      },
    });
    const lastY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY;
    y = (lastY || y) + 4;
  }

  if (template.showSignatures) {
    y = ensureSpace(doc, y, 38);
    y = drawSectionBanner(doc, y, 'Firmas', accentRgb);
    const labels = [
      template.includeAthleteSignature ? 'Firma del Deportista / Alumno' : null,
      template.includeTutorSignature ? 'Firma de Padre / Madre / Tutor' : null,
      template.includeInstitutionSignature ? 'Firma Responsable Institucional' : null,
    ].filter(Boolean) as string[];

    const gap = 4;
    const boxW = (186 - gap * (Math.max(1, labels.length) - 1)) / Math.max(1, labels.length);
    labels.forEach((lbl, idx) => {
      const bx = 12 + idx * (boxW + gap);
      doc.setDrawColor(168, 162, 158);
      doc.rect(bx, y, boxW, 27);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.setTextColor(41, 37, 36);
      doc.text(lbl, bx + 2, y + 4);
      doc.setDrawColor(120, 113, 108);
      doc.line(bx + 2.5, y + 16, bx + boxW - 2.5, y + 16);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.text('Aclaración: _____________________', bx + 2.5, y + 20.5);
      if (template.showSignatureDniAndDate) {
        doc.text('DNI: _____________  Fecha: ___/___/___', bx + 2.5, y + 24.5);
      }
    });
  }

  const instSafe = identity.fullName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
  return finalizePdfResult(doc, `${instSafe}_Ficha_En_Blanco.pdf`, identity.fullName, 'FICHA EN BLANCO');
}

export async function buildAdminRegistryPdf(params: {
  institution: Institution;
  records: EnrollmentRecord[];
  template: EnrollmentDocumentTemplate;
  emittedByName?: string;
}): Promise<GeneratedPdfResult> {
  const { institution, records, template, emittedByName } = params;
  const identity = resolveInstitutionDocumentIdentity(institution, template);
  const accentRgb = hexToRgb(identity.primaryColor);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const todayISO = new Date().toISOString().slice(0, 10);

  const registryTemplate: EnrollmentDocumentTemplate = {
    ...template,
    documentTitle: 'REGISTRO ADMINISTRATIVO DE INSCRIPTOS',
    documentSubtitle: 'CONTROL DE INGRESOS, PAGOS, VENCIMIENTOS Y ESTADO DE LEGAJOS',
    showAthletePhoto: false,
    keepEmptyPhotoBox: false,
  };

  let y = await drawOfficialHeader({
    doc,
    institution,
    template: registryTemplate,
    legajoOrDocNumber: `${records.length} REG.`,
    emissionDateISO: todayISO,
    isBlank: false,
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(68, 64, 60);
  doc.text(
    `Emitido por: ${emittedByName || 'Administración'} · Cantidad de inscriptos incluidos: ${records.length}`,
    12,
    y
  );
  y += 4;

  autoTable(doc, {
    startY: y,
    margin: { left: 12, right: 12, bottom: 16 },
    theme: 'grid',
    head: [
      [
        'Nombre completo',
        'DNI',
        'Fecha de ingreso',
        'Pago',
        'Fecha de vencimiento',
        'Estado',
      ],
    ],
    body: records.map((r) => {
      const paymentText = `${r.firstPaymentStatus}${
        r.amountPaid !== undefined
          ? ` (${identity.currency} ${r.amountPaid.toLocaleString('es-AR')})`
          : ` (${identity.currency} ${r.finalMonthlyFee.toLocaleString('es-AR')})`
      }`;
      return [
        `${r.fullName}\n${r.legajoCode} · ${r.discipline}`,
        r.dni,
        formatDateDisplay(r.enrollmentDateISO || r.createdAtISO),
        paymentText,
        formatDateDisplay(r.nextDueDateISO || r.medicalExpiryISO),
        r.status,
      ];
    }),
    styles: {
      font: 'helvetica',
      fontSize: 7.6,
      cellPadding: 2,
      lineColor: [214, 211, 209],
      lineWidth: 0.2,
      textColor: [28, 25, 23],
      valign: 'middle',
    },
    headStyles: {
      fillColor: accentRgb,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 54 },
      1: { cellWidth: 24 },
      2: { cellWidth: 26 },
      3: { cellWidth: 34 },
      4: { cellWidth: 26 },
      5: { cellWidth: 22, fontStyle: 'bold' },
    },
  });

  const instSafe = identity.fullName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
  return finalizePdfResult(
    doc,
    `${instSafe}_Registro_Administrativo.pdf`,
    identity.fullName,
    'REGISTRO ADMINISTRATIVO'
  );
}

export function downloadPdfBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
