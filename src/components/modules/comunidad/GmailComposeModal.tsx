import React, { useMemo, useRef, useState } from 'react';
import {
  Bold,
  Clock,
  Download,
  Edit3,
  Eye,
  FileDown,
  FileText,
  Italic,
  List,
  Maximize2,
  Minimize2,
  Minus,
  Paperclip,
  Printer,
  Send,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { AudienceSegment } from '../../../lib/comunidadUtils';
import {
  GMAIL_AUDIENCE_COUNTS,
  GmailLabel,
  GmailRecipientSuggestion,
} from '../../../lib/gmailService';
import {
  GmailDocumentExportData,
  exportGmailDocumentPdf,
  exportGmailDocumentWord,
  printGmailDocument,
} from '../../../lib/gmailExporters';
import { MediaAttachment } from '../../../lib/mediaUtils';
import { MediaAttachmentUploader } from '../../MediaAttachmentUploader';
import { OFFICIAL_TEMPLATES } from './GmailOfficialTemplateView';

export interface ComposeDraftPayload {
  draftId?: string;
  title: string;
  to: string;
  cc: string;
  bcc: string;
  subject: string;
  body: string;
  segment: AudienceSegment | 'Personalizado';
  labelIds: string[];
  attachments: MediaAttachment[];
  templateName?: string;
  scheduledFor?: string;
}

interface GmailComposeModalProps {
  initial: ComposeDraftPayload;
  suggestions: GmailRecipientSuggestion[];
  labels: GmailLabel[];
  signature: string;
  autoAppendSignature: boolean;
  instName: string;
  instCode: string;
  instInitials: string;
  instRubro: string;
  instAddress: string;
  fromName: string;
  fromEmail: string;
  isDark: boolean;
  onToast?: (msg: string) => void;
  onCloseSaveDraft: (draft: ComposeDraftPayload) => void;
  onDiscard: (draftId?: string) => void;
  onSend: (payload: ComposeDraftPayload) => void;
}

export const GmailComposeModal: React.FC<GmailComposeModalProps> = ({
  initial,
  suggestions,
  labels,
  signature,
  autoAppendSignature,
  instName,
  instCode,
  instInitials,
  instRubro,
  instAddress,
  fromName,
  fromEmail,
  isDark,
  onToast,
  onCloseSaveDraft,
  onDiscard,
  onSend,
}) => {
  const [to, setTo] = useState(initial.to);
  const [cc, setCc] = useState(initial.cc);
  const [bcc, setBcc] = useState(initial.bcc);
  const [showCc, setShowCc] = useState(Boolean(initial.cc));
  const [showBcc, setShowBcc] = useState(Boolean(initial.bcc));
  const [subject, setSubject] = useState(initial.subject);
  const [body, setBody] = useState(initial.body);
  const [segment, setSegment] = useState<AudienceSegment | 'Personalizado'>(initial.segment);
  const [labelIds, setLabelIds] = useState<string[]>(initial.labelIds);
  const [attachments, setAttachments] = useState<MediaAttachment[]>(initial.attachments);
  const [templateName, setTemplateName] = useState<string | undefined>(initial.templateName);
  const [scheduledFor, setScheduledFor] = useState<string>(initial.scheduledFor || '');

  const [minimized, setMinimized] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showAttach, setShowAttach] = useState(initial.attachments.length > 0);
  const [showTemplates, setShowTemplates] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [showLabels, setShowLabels] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [includeSig, setIncludeSig] = useState(autoAppendSignature);
  const [exportingWord, setExportingWord] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const filteredSuggestions = useMemo(() => {
    const q = to.trim().toLowerCase();
    if (!q) return suggestions.slice(0, 8);
    return suggestions
      .filter(
        (s) =>
          s.label.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          s.meta.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [suggestions, to]);

  const currentPayload = (): ComposeDraftPayload => ({
    draftId: initial.draftId,
    title: initial.title,
    to: to.trim(),
    cc: cc.trim(),
    bcc: bcc.trim(),
    subject: subject.trim(),
    body,
    segment,
    labelIds,
    attachments,
    templateName,
    scheduledFor: scheduledFor || undefined,
  });

  const handleClose = () => {
    const p = currentPayload();
    if (p.to || p.subject || p.body.trim()) {
      onCloseSaveDraft(p);
    } else {
      onDiscard(initial.draftId);
    }
  };

  const applyFormat = (kind: 'bold' | 'italic' | 'list') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? body.length;
    const end = el.selectionEnd ?? body.length;
    const selected = body.slice(start, end);
    let inserted = '';
    if (kind === 'bold') inserted = `**${selected || 'texto'}**`;
    else if (kind === 'italic') inserted = `_${selected || 'texto'}_`;
    else inserted = `\n• ${selected || 'Elemento de lista'}`;
    const next = body.slice(0, start) + inserted + body.slice(end);
    setBody(next);
    window.setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + inserted.length, start + inserted.length);
    }, 0);
  };

  const applyTemplate = (tplId: string) => {
    const tpl = OFFICIAL_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    setSubject(tpl.buildSubject(instCode));
    setBody(tpl.buildBody(instName, instRubro, instAddress));
    setTemplateName(tpl.name);
    setShowTemplates(false);
    setErrorMsg(null);
  };

  const toggleLabel = (id: string) => {
    setLabelIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedTo =
      segment !== 'Personalizado'
        ? `${segment} (${GMAIL_AUDIENCE_COUNTS[segment]} dest.)`
        : to.trim();
    if (!resolvedTo) {
      setErrorMsg('Indicá al menos un destinatario o elegí un segmento.');
      return;
    }
    if (!subject.trim()) {
      setErrorMsg('Agregá un asunto antes de enviar el correo.');
      return;
    }
    const trimmedBody = body.trim();
    const finalBody =
      includeSig && signature.trim() && !trimmedBody.includes(signature.trim())
        ? `${trimmedBody}\n\n${signature.trim()}`
        : trimmedBody;
    onSend({
      ...currentPayload(),
      to: resolvedTo,
      subject: subject.trim(),
      body: finalBody || '(Sin cuerpo de mensaje)',
    });
  };

  const buildExportData = (): GmailDocumentExportData => {
    const resolvedTo =
      segment !== 'Personalizado'
        ? `${segment} (${GMAIL_AUDIENCE_COUNTS[segment]} dest.)`
        : to.trim() || 'destinatario@correo.com';
    const trimmedBody = body.trim();
    const finalBody =
      includeSig && signature.trim() && !trimmedBody.includes(signature.trim())
        ? trimmedBody
          ? `${trimmedBody}\n\n${signature.trim()}`
          : signature.trim()
        : trimmedBody || '(Sin cuerpo de mensaje)';
    return {
      instName,
      instInitials,
      fromName,
      fromEmail,
      to: resolvedTo,
      cc: cc.trim() || undefined,
      subject: subject.trim() || '(Sin asunto)',
      body: finalBody,
      templateName,
      attachmentNames: attachments.map((a) => a.name),
      badgeLabel: 'Oficial',
    };
  };

  const handlePrint = () => {
    try {
      onToast?.('Preparando impresión...');
      printGmailDocument(buildExportData());
    } catch {
      onToast?.('No se pudo preparar la impresión.');
    }
  };

  const handleExportPdf = () => {
    try {
      exportGmailDocumentPdf(buildExportData());
      onToast?.('Descargando PDF...');
    } catch {
      onToast?.('No se pudo generar el PDF.');
    }
  };

  const handleExportWord = async () => {
    if (exportingWord) return;
    setExportingWord(true);
    try {
      await exportGmailDocumentWord(buildExportData());
      onToast?.('Descargando Word...');
    } catch {
      onToast?.('No se pudo generar el archivo Word.');
    } finally {
      setExportingWord(false);
    }
  };

  const winBg = isDark
    ? 'bg-[#151A24] text-slate-100 border-white/15'
    : 'bg-white text-slate-900 border-slate-200';
  const headerBg = isDark
    ? 'bg-[#1F2735] text-slate-100'
    : 'bg-[#F2F6FC] text-slate-900';
  const lineCls = isDark ? 'border-white/10' : 'border-slate-200';

  if (minimized) {
    return (
      <div
        className={`fixed bottom-4 right-4 z-50 w-72 rounded-t-xl border shadow-2xl overflow-hidden flex items-center justify-between px-3.5 py-2.5 cursor-pointer ${headerBg} ${lineCls}`}
        onClick={() => setMinimized(false)}
      >
        <span className="text-xs font-semibold truncate">
          {subject.trim() || initial.title}
        </span>
        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setMinimized(false)}
            className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
            title="Restaurar"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleClose}
            className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
            title="Guardar borrador y cerrar"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={
        expanded
          ? 'fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-3 sm:p-6'
          : 'fixed bottom-0 right-2 sm:right-6 z-50 w-[calc(100vw-1rem)] max-w-[560px]'
      }
    >
      <form
        onSubmit={handleSubmit}
        className={`border shadow-2xl flex flex-col overflow-hidden ${winBg} ${
          expanded
            ? 'w-full max-w-3xl h-[86vh] rounded-2xl'
            : 'rounded-t-2xl max-h-[82vh]'
        }`}
      >
        {/* Header Bar */}
        <div className={`flex items-center justify-between px-4 py-2.5 border-b ${headerBg} ${lineCls}`}>
          <span className="text-sm font-semibold truncate pr-2">
            {subject.trim() || initial.title}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setPreviewMode((v) => !v)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                previewMode
                  ? 'bg-[#0B57D0] text-white'
                  : 'hover:bg-black/10 dark:hover:bg-white/10'
              }`}
              title={previewMode ? 'Volver a editar' : 'Ver vista previa del correo'}
            >
              {previewMode ? (
                <>
                  <Edit3 className="w-3 h-3" />
                  <span>Editar</span>
                </>
              ) : (
                <>
                  <Eye className="w-3 h-3" />
                  <span>Vista previa</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMinimized(true)}
              className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              title="Minimizar"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              title={expanded ? 'Tamaño normal' : 'Pantalla completa'}
            >
              {expanded ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              title="Guardar borrador y cerrar"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* To / Cc / Bcc / Subject */}
        <div className={`px-4 divide-y text-xs ${lineCls}`}>
          <div className="relative py-2 flex items-center gap-2">
            <span className="text-slate-500 w-10 shrink-0">Para</span>
            <input
              type="text"
              value={segment !== 'Personalizado' ? `${segment} (${GMAIL_AUDIENCE_COUNTS[segment]} dest.)` : to}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => window.setTimeout(() => setShowSuggestions(false), 160)}
              onChange={(e) => {
                setSegment('Personalizado');
                setTo(e.target.value);
                setErrorMsg(null);
                setShowSuggestions(true);
              }}
              placeholder="destinatario@correo.com o elegí un grupo"
              className="flex-1 bg-transparent outline-none min-w-0"
            />
            <div className="flex items-center gap-2 text-[11px] text-slate-500 shrink-0">
              <button
                type="button"
                onClick={() => setShowCc((v) => !v)}
                className="hover:text-blue-600 cursor-pointer"
              >
                Cc
              </button>
              <button
                type="button"
                onClick={() => setShowBcc((v) => !v)}
                className="hover:text-blue-600 cursor-pointer"
              >
                Cco
              </button>
            </div>

            {showSuggestions && filteredSuggestions.length > 0 && (
              <div
                className={`absolute left-10 right-0 top-full mt-0.5 z-20 rounded-xl border shadow-xl max-h-56 overflow-y-auto ${winBg} ${lineCls}`}
              >
                {filteredSuggestions.map((s) => (
                  <button
                    key={`${s.kind}_${s.email}_${s.label}`}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      if (s.kind === 'segment' && s.segment) {
                        setSegment(s.segment);
                        setTo('');
                      } else {
                        setSegment('Personalizado');
                        setTo(s.email);
                      }
                      setShowSuggestions(false);
                      setErrorMsg(null);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-blue-500/10 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{s.label}</p>
                      <p className="text-[11px] text-slate-500 truncate">{s.email}</p>
                    </div>
                    <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">
                      {s.meta}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {showCc && (
            <div className="py-2 flex items-center gap-2">
              <span className="text-slate-500 w-10 shrink-0">Cc</span>
              <input
                type="text"
                value={cc}
                onChange={(e) => setCc(e.target.value)}
                placeholder="Copia para otros correos"
                className="flex-1 bg-transparent outline-none"
              />
            </div>
          )}

          {showBcc && (
            <div className="py-2 flex items-center gap-2">
              <span className="text-slate-500 w-10 shrink-0">Cco</span>
              <input
                type="text"
                value={bcc}
                onChange={(e) => setBcc(e.target.value)}
                placeholder="Copia oculta"
                className="flex-1 bg-transparent outline-none"
              />
            </div>
          )}

          <div className="py-2 flex items-center gap-2">
            <input
              type="text"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="Asunto"
              className="flex-1 bg-transparent outline-none font-medium"
            />
          </div>
        </div>

        {/* Selected Labels & Template note */}
        {(labelIds.length > 0 || templateName || scheduledFor) && (
          <div className={`px-4 py-1.5 border-b text-[11px] flex flex-wrap items-center gap-2 text-slate-500 ${lineCls}`}>
            {templateName && <span>Plantilla: {templateName}</span>}
            {scheduledFor && <span>Programado: {scheduledFor.replace('T', ' ')}</span>}
            {labelIds.map((id) => {
              const lbl = labels.find((l) => l.id === id);
              if (!lbl) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleLabel(id)}
                  className="inline-flex items-center gap-1 hover:text-rose-500 cursor-pointer"
                >
                  <span
                    className="w-2 h-2 rounded-full inline-block"
                    style={{ backgroundColor: lbl.color }}
                  />
                  <span>{lbl.name}</span>
                  <X className="w-3 h-3" />
                </button>
              );
            })}
          </div>
        )}

        {/* Body or Live Official Letterhead Preview */}
        <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3">
          {previewMode ? (
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-white text-slate-900 shadow-sm">
              <div className="px-4 py-3 border-b border-slate-100 space-y-1 text-xs">
                <p>
                  <span className="text-slate-400 mr-2">Para:</span>
                  <span className="font-medium">
                    {segment !== 'Personalizado'
                      ? `${segment} (${GMAIL_AUDIENCE_COUNTS[segment]} dest.)`
                      : to.trim() || 'destinatario@correo.com'}
                  </span>
                </p>
                <p>
                  <span className="text-slate-400 mr-2">Asunto:</span>
                  <span className="font-bold text-[#0B57D0]">
                    {subject.trim() || '(Sin asunto)'}
                  </span>
                </p>
              </div>
              <div className="p-4 sm:p-5 space-y-4">
                <div className="rounded-lg bg-[#0B57D0] text-white px-4 py-3 flex items-center justify-between gap-2">
                  <span className="font-bold text-xs tracking-wide uppercase truncate">
                    {instName}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider opacity-90 shrink-0">
                    Oficial
                  </span>
                </div>
                <div className="text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                  {(body.trim() || '(Escribí tu mensaje para ver la vista previa)') +
                    (includeSig && signature.trim() && !body.includes(signature.trim())
                      ? `\n\n${signature.trim()}`
                      : '')}
                </div>
                {attachments.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                    {attachments.map((att) => (
                      <div
                        key={att.id}
                        className="rounded-lg overflow-hidden border border-slate-200 bg-slate-50"
                      >
                        {att.kind === 'video' ? (
                          <video src={att.dataUrl} controls className="w-full h-32 object-cover bg-black" />
                        ) : (
                          <img
                            src={att.dataUrl}
                            alt={att.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-32 object-cover"
                          />
                        )}
                        <p className="px-2 py-1 text-[11px] text-slate-500 truncate">{att.name}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <textarea
              ref={textareaRef}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Escribí tu mensaje…"
              rows={expanded ? 14 : 9}
              className="flex-1 w-full bg-transparent outline-none text-sm leading-relaxed resize-none min-h-[160px]"
            />
          )}

          {showAttach && (
            <MediaAttachmentUploader
              attachments={attachments}
              onChange={setAttachments}
              label="Adjuntar imágenes, videos o archivos"
              compact
              isDark={isDark}
            />
          )}

          {showSchedule && (
            <div className={`p-3 rounded-xl border text-xs flex flex-wrap items-center gap-2 ${lineCls}`}>
              <Clock className="w-4 h-4 text-blue-500 shrink-0" />
              <span className="font-medium">Programar envío:</span>
              <input
                type="datetime-local"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-white/15 bg-transparent text-xs"
              />
              {scheduledFor && (
                <button
                  type="button"
                  onClick={() => setScheduledFor('')}
                  className="text-slate-500 hover:text-rose-500 cursor-pointer"
                >
                  Quitar
                </button>
              )}
            </div>
          )}

          {showTemplates && (
            <div className={`p-2 rounded-xl border grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs ${lineCls}`}>
              {OFFICIAL_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl.id)}
                  className="text-left px-3 py-2 rounded-lg hover:bg-blue-500/10 cursor-pointer"
                >
                  <p className="font-semibold text-blue-600 dark:text-blue-400 truncate">
                    {tpl.name}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">{tpl.description}</p>
                </button>
              ))}
            </div>
          )}

          {showLabels && (
            <div className={`p-2 rounded-xl border flex flex-wrap gap-1.5 text-xs ${lineCls}`}>
              {labels.map((lbl) => {
                const active = labelIds.includes(lbl.id);
                return (
                  <button
                    key={lbl.id}
                    type="button"
                    onClick={() => toggleLabel(lbl.id)}
                    className={`px-2.5 py-1 rounded-lg border inline-flex items-center gap-1.5 cursor-pointer ${
                      active
                        ? 'border-blue-500 bg-blue-500/10 font-semibold'
                        : `${lineCls} hover:bg-black/5 dark:hover:bg-white/5`
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full inline-block"
                      style={{ backgroundColor: lbl.color }}
                    />
                    <span>{lbl.name}</span>
                  </button>
                );
              })}
            </div>
          )}

          {errorMsg && (
            <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{errorMsg}</p>
          )}
        </div>

        {/* Footer Actions */}
        <div className={`px-4 py-2.5 border-t flex flex-wrap items-center justify-between gap-2 ${lineCls}`}>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{scheduledFor ? 'Programar' : 'Enviar'}</span>
            </button>

            <button
              type="button"
              onClick={() => applyFormat('bold')}
              title="Negrita"
              className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyFormat('italic')}
              title="Cursiva"
              className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyFormat('list')}
              title="Lista"
              className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowAttach((v) => !v)}
              title="Adjuntar archivo multimedia"
              className={`p-2 rounded-lg cursor-pointer ${
                showAttach ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400' : 'hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <Paperclip className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setPreviewMode(false);
                setShowTemplates((v) => !v);
              }}
              title="Insertar plantilla oficial"
              className={`px-2 py-1.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                showTemplates ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400' : 'hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Plantillas</span>
            </button>
            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              title="Etiquetas"
              className={`p-2 rounded-lg cursor-pointer ${
                showLabels ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400' : 'hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowSchedule((v) => !v)}
              title="Programar envío"
              className={`p-2 rounded-lg cursor-pointer ${
                showSchedule ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400' : 'hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
            </button>
            <label className="ml-1 inline-flex items-center gap-1 text-[11px] text-slate-500 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeSig}
                onChange={(e) => setIncludeSig(e.target.checked)}
              />
              <span>Firma</span>
            </label>
          </div>

          <div className="flex items-center gap-1 flex-wrap">
            <button
              type="button"
              onClick={handlePrint}
              title="Imprimir con membrete oficial"
              className="px-2 py-1.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Imprimir</span>
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              title="Descargar en PDF"
              className="px-2 py-1.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PDF</span>
            </button>
            <button
              type="button"
              onClick={() => void handleExportWord()}
              disabled={exportingWord}
              title="Descargar en Word (.docx)"
              className="px-2 py-1.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer disabled:opacity-50"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>{exportingWord ? 'Generando...' : 'Word'}</span>
            </button>
            <span className="mx-0.5 h-4 w-px bg-slate-300/60 dark:bg-white/15" aria-hidden="true" />
            <button
              type="button"
              onClick={() => onDiscard(initial.draftId)}
              title="Descartar borrador"
              className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
