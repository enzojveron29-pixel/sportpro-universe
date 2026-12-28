import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  ClipboardList,
  Download,
  Eye,
  FilePlus,
  FileCheck2,
  History,
  Lock,
  Mail,
  MessageSquare,
  Printer,
  Share2,
  Shield,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Institution, SportProRole } from '../../../types/sportpro';
import { EnrollmentRecord } from '../../../lib/enrollmentUtils';
import {
  EnrollmentDocumentTemplate,
  EnrollmentEmittedDocument,
  fetchEnrollmentDocumentsFromServer,
  loadEmittedDocsLocal,
  pushEmittedDocMetaToFirestore,
  saveEmittedDocsLocal,
  saveEnrollmentDocumentToServer,
} from '../../../lib/enrollmentDocumentsStore';
import {
  buildAdminRegistryPdf,
  buildBlankEnrollmentPdf,
  buildEnrollmentSheetPdf,
  downloadPdfBlob,
} from '../../../lib/enrollmentPdfGenerator';
import { AdminRegistryDocument, EnrollmentSheetDocument } from './EnrollmentSheetDocument';

export type DocumentModalMode = 'ficha' | 'blanco' | 'registro';
export type DocumentModalDrawer = 'versions' | 'share' | null;
export type DocumentModalAutoAction = 'print' | 'pdf' | null;

interface EnrollmentDocumentModalProps {
  open: boolean;
  initialMode?: DocumentModalMode;
  initialDrawer?: DocumentModalDrawer;
  autoAction?: DocumentModalAutoAction;
  record: EnrollmentRecord | null;
  allRecords: EnrollmentRecord[];
  institution: Institution;
  templates: EnrollmentDocumentTemplate[];
  isStaff: boolean;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole | string;
  onClose: () => void;
  onAuditLog: (action: string, moduleId: string, detail: string) => void;
  onNotify: (payload: { title: string; body: string; level: 'info' | 'warning'; moduleId: string }) => void;
  onOpenTemplatesTab?: () => void;
}

export const EnrollmentDocumentModal: React.FC<EnrollmentDocumentModalProps> = ({
  open,
  initialMode = 'ficha',
  initialDrawer = null,
  autoAction = null,
  record,
  allRecords,
  institution,
  templates,
  isStaff,
  actorUid,
  actorName,
  actorRole,
  onClose,
  onAuditLog,
  onNotify,
  onOpenTemplatesTab,
}) => {
  const defaultTemplate = useMemo(
    () => templates.find((t) => t.isDefault) || templates[0],
    [templates]
  );
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    () => defaultTemplate?.id || ''
  );
  const [mode, setMode] = useState<DocumentModalMode>(initialMode);
  const [recipientMode, setRecipientMode] = useState<'administrativa' | 'publica'>(
    isStaff ? 'administrativa' : 'publica'
  );
  const [zoom, setZoom] = useState<number>(100);
  const [busyAction, setBusyAction] = useState<string>('');
  const [feedbackMsg, setFeedbackMsg] = useState<string>('');
  const [showVersionDrawer, setShowVersionDrawer] = useState(initialDrawer === 'versions');
  const [showSharePanel, setShowSharePanel] = useState(initialDrawer === 'share');
  const [shareEmail, setShareEmail] = useState('');
  const [shareNote, setShareNote] = useState('');
  const [emittedDocs, setEmittedDocs] = useState<EnrollmentEmittedDocument[]>(() =>
    loadEmittedDocsLocal(institution.id)
  );
  const [selectedRegistryIds, setSelectedRegistryIds] = useState<string[]>(() =>
    record ? [record.id] : allRecords.slice(0, 12).map((r) => r.id)
  );

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setRecipientMode(isStaff ? 'administrativa' : 'publica');
    setFeedbackMsg('');
    setShowVersionDrawer(initialDrawer === 'versions');
    setShowSharePanel(initialDrawer === 'share');
    if (record) {
      setShareEmail(
        record.isMinor
          ? record.tutorEmail || (record.email.includes('@') ? record.email : '')
          : record.email.includes('@')
          ? record.email
          : ''
      );
      if (initialMode === 'registro' && selectedRegistryIds.length === 0) {
        setSelectedRegistryIds([record.id]);
      }
    }
    if (defaultTemplate && !templates.some((t) => t.id === selectedTemplateId)) {
      setSelectedTemplateId(defaultTemplate.id);
    }
  }, [open, initialMode, initialDrawer, record?.id, isStaff, defaultTemplate?.id]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const localDocs = loadEmittedDocsLocal(institution.id);
    setEmittedDocs(localDocs);
    void fetchEnrollmentDocumentsFromServer(institution.id, String(actorRole)).then((serverDocs) => {
      if (!active || serverDocs.length === 0) return;
      const mergedMap = new Map<string, EnrollmentEmittedDocument>();
      [...serverDocs, ...localDocs].forEach((d) => {
        if (!mergedMap.has(d.documentId)) mergedMap.set(d.documentId, d);
      });
      const merged = Array.from(mergedMap.values()).sort(
        (a, b) => new Date(b.generatedAtISO).getTime() - new Date(a.generatedAtISO).getTime()
      );
      setEmittedDocs(merged);
      saveEmittedDocsLocal(institution.id, merged);
    });
    return () => {
      active = false;
    };
  }, [open, institution.id, actorRole]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId) || defaultTemplate,
    [templates, selectedTemplateId, defaultTemplate]
  );

  const effectiveRecipientMode: 'administrativa' | 'publica' = isStaff
    ? recipientMode
    : 'publica';

  const registryRecords = useMemo(() => {
    if (selectedRegistryIds.length === 0) return record ? [record] : allRecords;
    const picked = allRecords.filter((r) => selectedRegistryIds.includes(r.id));
    return picked.length > 0 ? picked : record ? [record] : [];
  }, [allRecords, selectedRegistryIds, record]);

  const relevantHistoryDocs = useMemo(() => {
    const filtered = emittedDocs.filter((d) => {
      if (!isStaff && (d.recipientMode === 'administrativa' || d.documentKind === 'registro_administrativo')) {
        return false;
      }
      if (mode === 'blanco') return d.documentKind === 'ficha_blanco';
      if (mode === 'registro') return d.documentKind === 'registro_administrativo';
      if (record) return d.enrollmentId === record.id && d.documentKind === 'ficha_inscripcion';
      return true;
    });
    return filtered;
  }, [emittedDocs, isStaff, mode, record]);

  if (!open || !activeTemplate) return null;

  const generateCurrentPdf = async () => {
    if (mode === 'blanco') {
      return buildBlankEnrollmentPdf({ institution, template: activeTemplate });
    }
    if (mode === 'registro') {
      if (!isStaff) {
        throw new Error('Solo personal autorizado puede emitir el Registro Administrativo.');
      }
      return buildAdminRegistryPdf({
        institution,
        records: registryRecords,
        template: activeTemplate,
        emittedByName: actorName,
      });
    }
    if (!record) {
      throw new Error('Seleccioná un legajo para generar la ficha de inscripción.');
    }
    return buildEnrollmentSheetPdf({
      record,
      institution,
      template: activeTemplate,
      recipientMode: effectiveRecipientMode,
    });
  };

  const archiveVersion = async (pdfBase64: string) => {
    const targetEnrollId =
      mode === 'blanco'
        ? 'blank_template'
        : mode === 'registro'
        ? 'admin_registry'
        : record?.id || 'unknown';
    const targetLegajo =
      mode === 'blanco'
        ? 'FICHA-BLANCO'
        : mode === 'registro'
        ? `REG-${registryRecords.length}`
        : record?.legajoCode || 'N/A';
    const docKind =
      mode === 'blanco'
        ? 'ficha_blanco'
        : mode === 'registro'
        ? 'registro_administrativo'
        : 'ficha_inscripcion';
    const docTitle =
      mode === 'blanco'
        ? `Ficha en Blanco — ${activeTemplate.name}`
        : mode === 'registro'
        ? `Registro Administrativo (${registryRecords.length} inscriptos)`
        : `Ficha ${record?.legajoCode || ''} — ${record?.fullName || ''}`;

    const saved = await saveEnrollmentDocumentToServer({
      institutionId: institution.id,
      enrollmentId: targetEnrollId,
      legajoCode: targetLegajo,
      documentKind: docKind,
      recipientMode: mode === 'registro' ? 'administrativa' : effectiveRecipientMode,
      templateId: activeTemplate.id,
      templateName: activeTemplate.name,
      title: docTitle,
      actorUid,
      actorName,
      actorRole: String(actorRole),
      pdfBase64,
    });

    setEmittedDocs((prev) => {
      const updated = [
        saved,
        ...prev.map((item) =>
          item.enrollmentId === saved.enrollmentId &&
          item.documentKind === saved.documentKind &&
          item.status === 'Vigente'
            ? { ...item, status: 'Histórica' as const }
            : item
        ),
      ];
      saveEmittedDocsLocal(institution.id, updated);
      return updated;
    });
    void pushEmittedDocMetaToFirestore(institution.id, saved);
    return saved;
  };

  const handleDownloadPdf = async () => {
    setBusyAction('pdf');
    setFeedbackMsg('');
    try {
      const generated = await generateCurrentPdf();
      downloadPdfBlob(generated.blob, generated.fileName);
      let versionNote = '';
      if (isStaff) {
        const archived = await archiveVersion(generated.pdfBase64);
        versionNote = ` · Versión v${archived.versionNumber} archivada en repositorio inmutable`;
      }
      onAuditLog(
        'PDF Oficial Generado',
        'inscripcion_integral',
        `${generated.fileName} (${generated.totalPages} pág.)${versionNote}`
      );
      setFeedbackMsg(`PDF descargado (${generated.totalPages} pág. A4)${versionNote}.`);
    } catch (err) {
      setFeedbackMsg(err instanceof Error ? err.message : 'Error al generar el PDF.');
    } finally {
      setBusyAction('');
    }
  };

  const handlePrintSheet = () => {
    setFeedbackMsg('');
    document.body.classList.add('sp-enrollment-print-active');
    const cleanup = () => {
      document.body.classList.remove('sp-enrollment-print-active');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    try {
      window.focus();
      window.print();
    } catch {
      setFeedbackMsg('Tu navegador bloqueó la impresión directa. Usa el botón Descargar PDF.');
      cleanup();
    }
    window.setTimeout(cleanup, 60000);
    onAuditLog(
      'Impresión A4 Ficha de Inscripción',
      'inscripcion_integral',
      `${mode === 'blanco' ? 'Ficha en Blanco' : mode === 'registro' ? 'Registro Administrativo' : record?.legajoCode || ''} · ${institution.name}`
    );
  };

  const autoRanRef = useRef<string>('');
  useEffect(() => {
    if (!open || !autoAction) {
      autoRanRef.current = '';
      return;
    }
    const key = `${autoAction}:${initialMode}:${record?.id || 'none'}`;
    if (autoRanRef.current === key) return;
    autoRanRef.current = key;
    const timer = window.setTimeout(() => {
      if (autoAction === 'print') handlePrintSheet();
      if (autoAction === 'pdf') void handleDownloadPdf();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [open, autoAction, initialMode, record?.id]);

  const handleDownloadArchivedCopy = async (docItem: EnrollmentEmittedDocument) => {
    setBusyAction(`copy_${docItem.documentId}`);
    try {
      const qs = new URLSearchParams({ actorRole: String(actorRole) });
      const url = `/api/enrollment/documents/${encodeURIComponent(
        institution.id
      )}/${encodeURIComponent(docItem.documentId)}/download?${qs.toString()}`;
      const res = await fetch(url);
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || 'No se pudo descargar esta versión archivada.');
      }
      const blob = await res.blob();
      downloadPdfBlob(blob, `${docItem.legajoCode}_v${docItem.versionNumber}.pdf`);
      setFeedbackMsg(`Copia histórica v${docItem.versionNumber} descargada sin alterar el original.`);
    } catch (err) {
      setFeedbackMsg(err instanceof Error ? err.message : 'Error descargando copia.');
    } finally {
      setBusyAction('');
    }
  };

  const handleSendEmail = async () => {
    setBusyAction('email');
    try {
      const generated = await generateCurrentPdf();
      downloadPdfBlob(generated.blob, generated.fileName);
      let versionLabel = '';
      if (isStaff) {
        const archived = await archiveVersion(generated.pdfBase64);
        versionLabel = ` (Versión v${archived.versionNumber})`;
      }
      const target = shareEmail.trim();
      const subject = encodeURIComponent(
        `${institution.name} — Ficha de Inscripción ${record?.legajoCode || ''} (${record?.fullName || ''})`
      );
      const body = encodeURIComponent(
        [
          `Hola,`,
          ``,
          `Adjuntamos la Ficha de Inscripción oficial emitida por ${institution.name}${versionLabel}.`,
          record ? `Legajo: ${record.legajoCode} · Titular: ${record.fullName}` : '',
          shareNote ? `Nota: ${shareNote}` : '',
          ``,
          `Emitido desde SportPro.`,
        ]
          .filter(Boolean)
          .join('\n')
      );
      const link = document.createElement('a');
      link.href = `mailto:${encodeURIComponent(target)}?subject=${subject}&body=${body}`;
      link.click();
      onAuditLog('Ficha Enviada por Email', 'inscripcion_integral', `${record?.legajoCode || mode} -> ${target || 'destinatario manual'}`);
      setFeedbackMsg(`PDF descargado para adjuntar y correo preparado para ${target || 'destinatario'}.`);
    } catch (err) {
      setFeedbackMsg(err instanceof Error ? err.message : 'Error al preparar envío.');
    } finally {
      setBusyAction('');
    }
  };

  const handleNativeShare = async () => {
    setBusyAction('share');
    try {
      const generated = await generateCurrentPdf();
      const file = new File([generated.blob], generated.fileName, { type: 'application/pdf' });
      const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
      if (nav.share && (!nav.canShare || nav.canShare({ files: [file] }))) {
        await nav.share({
          title: `${institution.name} · Ficha de Inscripción`,
          text: record
            ? `Ficha oficial ${record.legajoCode} — ${record.fullName}`
            : `Ficha oficial — ${institution.name}`,
          files: [file],
        });
        setFeedbackMsg('Documento compartido correctamente.');
      } else {
        downloadPdfBlob(generated.blob, generated.fileName);
        setFeedbackMsg('El navegador no soporta compartir archivos directo; se descargó el PDF para reenviarlo.');
      }
    } catch {
      setFeedbackMsg('Envío cancelado o no disponible en este entorno.');
    } finally {
      setBusyAction('');
    }
  };

  const handleSendToInstitutionalChat = async () => {
    setBusyAction('chat');
    try {
      const generated = await generateCurrentPdf();
      const archived = isStaff ? await archiveVersion(generated.pdfBase64) : null;
      onNotify({
        title: `Ficha enviada: ${record?.fullName || institution.name}`,
        body: `${record?.legajoCode || mode} · ${
          archived ? `Versión v${archived.versionNumber} disponible en repositorio` : 'Copia emitida'
        }${shareNote ? ` · ${shareNote}` : ''}`,
        level: 'info',
        moduleId: 'inscripcion_integral',
      });
      onAuditLog(
        'Ficha Enviada a Canal Interno',
        'inscripcion_integral',
        `${record?.legajoCode || mode} (${effectiveRecipientMode})`
      );
      setFeedbackMsg('Notificación y copia registradas para el destinatario dentro de la institución.');
    } catch (err) {
      setFeedbackMsg(err instanceof Error ? err.message : 'No se pudo enviar notificación interna.');
    } finally {
      setBusyAction('');
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/85 backdrop-blur-sm flex flex-col no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Centro de Impresión y Documentación de Inscripción"
    >
      {/* Top Action Toolbar */}
      <div className="bg-[#0F172A] border-b border-white/10 px-4 py-3 text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <p className="text-[11px] font-mono text-slate-400">
              {institution.name} · Documento A4 Oficial
            </p>
            <h2 className="text-sm sm:text-base font-display font-bold flex items-center gap-2">
              <Eye className="w-4 h-4 text-emerald-400" />
              <span>
                {mode === 'blanco'
                  ? 'Ficha de Inscripción en Blanco'
                  : mode === 'registro'
                  ? 'Registro Administrativo de Inscriptos'
                  : `Vista Previa — ${record?.fullName || 'Ficha de Inscripción'} (${record?.legajoCode || ''})`}
              </span>
            </h2>
          </div>

          {/* Document Mode Switch */}
          <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-900 border border-white/10 text-[11px]">
            <button
              type="button"
              onClick={() => setMode('ficha')}
              disabled={!record}
              className={`px-2.5 py-1 rounded-md font-medium cursor-pointer disabled:opacity-40 ${
                mode === 'ficha' ? 'bg-white text-slate-900 font-semibold' : 'text-slate-300'
              }`}
            >
              Ficha Completa
            </button>
            <button
              type="button"
              onClick={() => setMode('blanco')}
              className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                mode === 'blanco' ? 'bg-white text-slate-900 font-semibold' : 'text-slate-300'
              }`}
            >
              Ficha en Blanco
            </button>
            {isStaff && (
              <button
                type="button"
                onClick={() => setMode('registro')}
                className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                  mode === 'registro' ? 'bg-white text-slate-900 font-semibold' : 'text-slate-300'
                }`}
              >
                Registro Admin.
              </button>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={handlePrintSheet}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimir Ficha</span>
          </button>

          <button
            type="button"
            disabled={busyAction === 'pdf'}
            onClick={() => void handleDownloadPdf()}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{busyAction === 'pdf' ? 'Generando PDF...' : 'Descargar PDF'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowVersionDrawer((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border font-medium flex items-center gap-1.5 cursor-pointer ${
              showVersionDrawer
                ? 'bg-sky-600 border-sky-500 text-white'
                : 'bg-slate-800 hover:bg-slate-700 border-white/15'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Descargar Copia ({relevantHistoryDocs.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSharePanel((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border font-medium flex items-center gap-1.5 cursor-pointer ${
              showSharePanel
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : 'bg-slate-800 hover:bg-slate-700 border-white/15'
            }`}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Enviar Ficha</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('blanco')}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <FilePlus className="w-3.5 h-3.5" />
            <span>Ficha en Blanco</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer ml-1"
            title="Cerrar vista previa"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Sub-toolbar: Template selector, Recipient Access Mode, Zoom */}
      <div className="bg-[#162032] border-b border-white/10 px-4 py-2 text-xs text-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2">
            <span className="text-slate-400">Plantilla:</span>
            <select
              value={activeTemplate.id}
              onChange={(e) => setSelectedTemplateId(e.target.value)}
              className="px-2.5 py-1 rounded bg-slate-900 border border-white/15 text-white text-xs"
            >
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.layoutProfile}){t.isDefault ? ' ★' : ''}
                </option>
              ))}
            </select>
          </label>

          {onOpenTemplatesTab && isStaff && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenTemplatesTab();
              }}
              className="text-sky-300 hover:text-sky-200 underline text-[11px] cursor-pointer"
            >
              Configurar plantillas
            </button>
          )}

          {mode === 'ficha' && (
            <div className="flex items-center gap-1.5 pl-2 border-l border-white/15">
              <Shield className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-slate-400">Destinatario:</span>
              {isStaff ? (
                <select
                  value={effectiveRecipientMode}
                  onChange={(e) =>
                    setRecipientMode(e.target.value as 'administrativa' | 'publica')
                  }
                  className="px-2 py-1 rounded bg-slate-900 border border-white/15 text-white text-xs"
                >
                  <option value="administrativa">Administración (Completa c/ Pagos)</option>
                  <option value="publica">Pública / Familia (Oculta Pagos Admin.)</option>
                </select>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-300 font-medium">
                  <Lock className="w-3 h-3" />
                  Pública / Familia (Datos de pago restringidos)
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(70, z - 10))}
            className="p-1 rounded bg-slate-900 border border-white/15 cursor-pointer"
            title="Alejar"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono tabular-nums w-11 text-center">{zoom}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(125, z + 10))}
            className="p-1 rounded bg-slate-900 border border-white/15 cursor-pointer"
            title="Acercar"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div className="bg-emerald-950/90 border-b border-emerald-500/30 px-4 py-2 text-xs text-emerald-200 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{feedbackMsg}</span>
          </span>
          <button type="button" onClick={() => setFeedbackMsg('')} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Preview + Optional Right Drawers */}
      <div className="flex-1 overflow-hidden flex">
        {/* Scrollable A4 Canvas */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-900/95">
          {mode === 'registro' && isStaff && (
            <div className="max-w-[210mm] mx-auto mb-4 p-3 rounded-xl bg-slate-800/90 border border-white/10 text-xs text-slate-200 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-sky-400" />
                  Inscriptos incluidos en el Registro Administrativo ({registryRecords.length}/
                  {allRecords.length})
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedRegistryIds(allRecords.map((r) => r.id))}
                    className="px-2 py-1 rounded bg-slate-900 border border-white/15 text-[11px] cursor-pointer"
                  >
                    Seleccionar todos
                  </button>
                  {record && (
                    <button
                      type="button"
                      onClick={() => setSelectedRegistryIds([record.id])}
                      className="px-2 py-1 rounded bg-slate-900 border border-white/15 text-[11px] cursor-pointer"
                    >
                      Solo actual
                    </button>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {allRecords.map((item) => {
                  const checked = selectedRegistryIds.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded border text-[11px] cursor-pointer ${
                        checked
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                          : 'bg-slate-900 border-white/10 text-slate-400'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedRegistryIds((prev) =>
                            prev.includes(item.id)
                              ? prev.filter((x) => x !== item.id)
                              : [...prev, item.id]
                          )
                        }
                        className="accent-emerald-500"
                      />
                      <span>{item.fullName}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div
            style={{
              transform: `scale(${zoom / 100})`,
              transformOrigin: 'top center',
            }}
          >
            {mode === 'registro' ? (
              <AdminRegistryDocument
                records={registryRecords}
                institution={institution}
                template={activeTemplate}
                emittedByName={actorName}
              />
            ) : (
              <EnrollmentSheetDocument
                record={mode === 'blanco' ? null : record}
                institution={institution}
                template={activeTemplate}
                recipientMode={effectiveRecipientMode}
                isBlank={mode === 'blanco'}
              />
            )}
          </div>
        </div>

        {/* Version History Drawer ("Descargar Copia") */}
        {showVersionDrawer && (
          <aside className="w-80 sm:w-96 bg-[#0F172A] border-l border-white/10 p-4 overflow-y-auto text-xs text-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div>
                <h3 className="font-bold text-sm flex items-center gap-1.5 text-white">
                  <ClipboardList className="w-4 h-4 text-sky-400" />
                  Copias Emitidas (Versiones)
                </h3>
                <p className="text-[11px] text-slate-400">
                  Las versiones anteriores se conservan intactas y auditables.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowVersionDrawer(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {relevantHistoryDocs.length === 0 ? (
              <div className="p-4 rounded-xl border border-white/10 bg-slate-900/70 text-slate-400 space-y-2">
                <p>Todavía no se archivaron copias PDF para esta vista.</p>
                <p>
                  Al presionar <strong>Descargar PDF</strong>, se guardará automáticamente la versión{' '}
                  <strong>v1</strong> con respaldo inmutable.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {relevantHistoryDocs.map((docItem) => (
                  <div
                    key={docItem.documentId}
                    className="p-3 rounded-xl border border-white/10 bg-slate-900/70 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-white">
                        v{docItem.versionNumber} · {docItem.legajoCode}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                          docItem.status === 'Vigente'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-slate-700/60 text-slate-300 border border-white/10'
                        }`}
                      >
                        {docItem.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 truncate">{docItem.title}</p>
                    <p className="text-[10px] text-slate-400">
                      {new Date(docItem.generatedAtISO).toLocaleString('es-AR')} ·{' '}
                      {docItem.generatedByName}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Vista: {docItem.recipientMode === 'publica' ? 'Pública / Familia' : 'Administrativa'} ·{' '}
                      {docItem.templateName}
                    </p>
                    <button
                      type="button"
                      disabled={busyAction === `copy_${docItem.documentId}`}
                      onClick={() => void handleDownloadArchivedCopy(docItem)}
                      className="w-full mt-1 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                      <span>Descargar Copia v{docItem.versionNumber}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </aside>
        )}

        {/* Share Drawer ("Enviar Ficha") */}
        {showSharePanel && (
          <aside className="w-80 sm:w-96 bg-[#0F172A] border-l border-white/10 p-4 overflow-y-auto text-xs text-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div>
                <h3 className="font-bold text-sm flex items-center gap-1.5 text-white">
                  <Share2 className="w-4 h-4 text-indigo-400" />
                  Enviar Ficha Oficial
                </h3>
                <p className="text-[11px] text-slate-400">
                  Respetando el modo de destinatario: <strong>{effectiveRecipientMode === 'publica' ? 'Pública / Familia' : 'Administrativa'}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSharePanel(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Email del destinatario (Socio / Familia / Secretaría)
                </label>
                <input
                  type="email"
                  value={shareEmail}
                  onChange={(e) => setShareEmail(e.target.value)}
                  placeholder="correo@ejemplo.com"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Mensaje breve opcional
                </label>
                <textarea
                  rows={2}
                  value={shareNote}
                  onChange={(e) => setShareNote(e.target.value)}
                  placeholder="Ej. Adjuntamos ficha de inscripción vigente..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-white"
                />
              </div>

              <button
                type="button"
                disabled={busyAction === 'email'}
                onClick={() => void handleSendEmail()}
                className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Enviar por Correo (Descargar PDF + Abrir Mail)</span>
              </button>

              <button
                type="button"
                disabled={busyAction === 'share'}
                onClick={() => void handleNativeShare()}
                className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 text-white font-medium flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Compartir PDF vía Dispositivo</span>
              </button>

              <button
                type="button"
                disabled={busyAction === 'chat'}
                onClick={() => void handleSendToInstitutionalChat()}
                className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Notificar y Registrar Envío en SportPro</span>
              </button>
            </div>
          </aside>
        )}
      </div>
    </div>
  );

  // Dedicated Print Portal (#sportpro-enrollment-print-root) revealed only during @media print
  const printPortal =
    typeof document !== 'undefined'
      ? createPortal(
          <div id="sportpro-enrollment-print-root" className="hidden print:block">
            {mode === 'registro' ? (
              <AdminRegistryDocument
                records={registryRecords}
                institution={institution}
                template={activeTemplate}
                emittedByName={actorName}
              />
            ) : (
              <EnrollmentSheetDocument
                record={mode === 'blanco' ? null : record}
                institution={institution}
                template={activeTemplate}
                recipientMode={effectiveRecipientMode}
                isBlank={mode === 'blanco'}
              />
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <>
      {typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent}
      {printPortal}
    </>
  );
};
