import React, { useState } from 'react';
import {
  Archive,
  ArrowLeft,
  CornerUpLeft,
  CornerUpRight,
  Download,
  ExternalLink,
  Eye,
  FileDown,
  FileText,
  Flag,
  Forward,
  Mail,
  OctagonAlert,
  Paperclip,
  Printer,
  RotateCcw,
  Send,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  GmailLabel,
  GmailMessage,
  SOURCE_MODULE_LABELS,
} from '../../../lib/gmailService';
import {
  GmailDocumentExportData,
  exportGmailDocumentPdf,
  exportGmailDocumentWord,
  printGmailDocument,
} from '../../../lib/gmailExporters';
import { MediaAttachment } from '../../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../../MediaAttachmentUploader';

interface GmailThreadViewProps {
  message: GmailMessage;
  labels: GmailLabel[];
  isDark: boolean;
  isTranslucent: boolean;
  instName: string;
  instInitials: string;
  userEmail: string;
  userName: string;
  onBack: () => void;
  onArchive: () => void;
  onSpam: () => void;
  onDelete: () => void;
  onRestore: () => void;
  onMarkUnread: () => void;
  onToggleStar: () => void;
  onToggleImportant: () => void;
  onToggleLabel: (labelId: string) => void;
  onOpenLinkedModule?: (moduleId: string) => void;
  onQuickReply: (body: string, attachments: MediaAttachment[]) => void;
  onOpenReplyModal: (replyAll: boolean) => void;
  onOpenForwardModal: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const GmailThreadView: React.FC<GmailThreadViewProps> = ({
  message,
  labels,
  isDark,
  isTranslucent,
  instName,
  instInitials,
  userEmail,
  userName,
  onBack,
  onArchive,
  onSpam,
  onDelete,
  onRestore,
  onMarkUnread,
  onToggleStar,
  onToggleImportant,
  onToggleLabel,
  onOpenLinkedModule,
  onQuickReply,
  onOpenReplyModal,
  onOpenForwardModal,
}) => {
  const [labelMenuOpen, setLabelMenuOpen] = useState(false);
  const [officialPreview, setOfficialPreview] = useState(false);
  const [quickReplyOpen, setQuickReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replyAttachments, setReplyAttachments] = useState<MediaAttachment[]>([]);
  const [exportingWord, setExportingWord] = useState(false);

  const handleSendQuickReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() && replyAttachments.length === 0) return;
    onQuickReply(replyText.trim(), replyAttachments);
    setReplyText('');
    setReplyAttachments([]);
    setQuickReplyOpen(false);
  };

  const formattedFullDate = (() => {
    const ts = Date.parse(message.dateISO);
    if (Number.isNaN(ts)) return '';
    return new Date(ts).toLocaleString('es-AR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  })();

  const buildExportData = (): GmailDocumentExportData => {
    const baseBody = message.body || '';
    const repliesText =
      message.replies && message.replies.length > 0
        ? message.replies
            .map(
              (r) =>
                `\n\n--- Respuesta de ${r.fromName} <${r.fromEmail}> ---\n${r.body}`
            )
            .join('')
        : '';
    const replyAttNames = (message.replies || []).flatMap((r) =>
      (r.attachments || []).map((a) => a.name)
    );
    return {
      instName,
      instInitials,
      fromName: message.fromName,
      fromEmail: message.fromEmail,
      to: message.to,
      cc: message.cc,
      subject: message.subject,
      body: `${baseBody}${repliesText}`.trim() || '(Sin contenido)',
      dateLabel: formattedFullDate || undefined,
      templateName: message.templateName,
      attachmentNames: [
        ...(message.attachments || []).map((a) => a.name),
        ...replyAttNames,
      ],
      badgeLabel: 'Oficial',
    };
  };

  const handlePrint = () => {
    try {
      printGmailDocument(buildExportData());
    } catch {
      // ignore print errors in restricted contexts
    }
  };

  const handleExportPdf = () => {
    try {
      exportGmailDocumentPdf(buildExportData());
    } catch {
      // ignore export errors
    }
  };

  const handleExportWord = async () => {
    if (exportingWord) return;
    setExportingWord(true);
    try {
      await exportGmailDocumentWord(buildExportData());
    } finally {
      setExportingWord(false);
    }
  };

  const iconBtnCls = isDark
    ? 'p-2 rounded-full text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer transition-colors'
    : 'p-2 rounded-full text-slate-600 hover:bg-slate-900/10 hover:text-slate-950 cursor-pointer transition-colors';

  const panelBg = isDark
    ? 'bg-[#111722] text-slate-100 border-white/10'
    : isTranslucent
    ? 'bg-white/92 backdrop-blur-md text-slate-900 border-white/60'
    : 'bg-white text-slate-900 border-slate-200';

  const linkedLabel = message.sourceModuleId
    ? SOURCE_MODULE_LABELS[message.sourceModuleId] || message.sourceModuleId
    : null;

  return (
    <div className={`flex flex-col flex-1 min-h-0 rounded-2xl border overflow-hidden ${panelBg}`}>
      {/* Toolbar */}
      <div
        className={`px-3 py-2 border-b flex flex-wrap items-center justify-between gap-2 print:hidden ${
          isDark ? 'border-white/10' : 'border-slate-200/80'
        }`}
      >
        <div className="flex items-center gap-0.5 flex-wrap">
          <button type="button" onClick={onBack} title="Volver a la lista" className={iconBtnCls}>
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="mx-1 h-4 w-px bg-slate-300/60 dark:bg-white/15" aria-hidden="true" />
          <button type="button" onClick={onArchive} title="Archivar" className={iconBtnCls}>
            <Archive className="w-4 h-4" />
          </button>
          <button type="button" onClick={onSpam} title="Marcar como spam" className={iconBtnCls}>
            <OctagonAlert className="w-4 h-4" />
          </button>
          {message.folder === 'papelera' || message.folder === 'spam' ? (
            <button type="button" onClick={onRestore} title="Restaurar a Recibidos" className={iconBtnCls}>
              <RotateCcw className="w-4 h-4" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={onDelete}
            title={message.folder === 'papelera' ? 'Eliminar definitivamente' : 'Mover a la papelera'}
            className={iconBtnCls}
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button type="button" onClick={onMarkUnread} title="Marcar como no leído" className={iconBtnCls}>
            <Mail className="w-4 h-4" />
          </button>
          <button type="button" onClick={onToggleImportant} title="Marcar importante" className={iconBtnCls}>
            <Flag
              className={`w-4 h-4 ${message.important ? 'text-amber-500 fill-amber-500' : ''}`}
            />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setLabelMenuOpen((v) => !v)}
              title="Etiquetas"
              className={iconBtnCls}
            >
              <Tag className="w-4 h-4" />
            </button>
            {labelMenuOpen && (
              <div
                className={`absolute left-0 top-full mt-1 z-20 w-48 rounded-xl border shadow-xl p-1.5 text-xs ${
                  isDark
                    ? 'bg-[#182030] border-white/15 text-slate-100'
                    : 'bg-white border-slate-200 text-slate-900'
                }`}
              >
                <p className="px-2.5 py-1 text-[11px] font-semibold text-slate-500">Etiquetar como:</p>
                {labels.map((lbl) => {
                  const checked = message.labelIds.includes(lbl.id);
                  return (
                    <button
                      key={lbl.id}
                      type="button"
                      onClick={() => onToggleLabel(lbl.id)}
                      className="w-full px-2.5 py-1.5 rounded-lg hover:bg-blue-500/10 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: lbl.color }}
                        />
                        <span className="truncate">{lbl.name}</span>
                      </span>
                      <span className="text-[11px] text-blue-600 font-bold">
                        {checked ? '✓' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setOfficialPreview((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              officialPreview
                ? 'bg-[#0B57D0] border-[#0B57D0] text-white'
                : isDark
                ? 'border-white/15 hover:bg-white/10 text-slate-200'
                : 'border-slate-200 hover:bg-slate-100 text-slate-700'
            }`}
          >
            {officialPreview ? <FileText className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{officialPreview ? 'Ver hilo' : 'Vista previa'}</span>
          </button>
          {linkedLabel && message.sourceModuleId && onOpenLinkedModule && (
            <button
              type="button"
              onClick={() => onOpenLinkedModule(message.sourceModuleId!)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                isDark
                  ? 'border-white/15 hover:bg-white/10 text-sky-300'
                  : 'border-slate-200 hover:bg-slate-100 text-[#0B57D0]'
              }`}
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Abrir en {linkedLabel}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handlePrint}
            title="Imprimir con membrete oficial"
            className={iconBtnCls}
          >
            <Printer className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            title="Descargar en PDF"
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              isDark
                ? 'border-white/15 hover:bg-white/10 text-slate-200'
                : 'border-slate-200 hover:bg-slate-100 text-slate-700'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={() => void handleExportWord()}
            disabled={exportingWord}
            title="Descargar en Word (.docx)"
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors disabled:opacity-50 ${
              isDark
                ? 'border-white/15 hover:bg-white/10 text-slate-200'
                : 'border-slate-200 hover:bg-slate-100 text-slate-700'
            }`}
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>{exportingWord ? 'Generando...' : 'Word'}</span>
          </button>
        </div>
      </div>

      {/* Scrollable Thread Content */}
      <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6 space-y-6">
        {/* Subject Row */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <h2 className="text-xl sm:text-2xl font-normal tracking-tight leading-snug break-words">
              {message.subject}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{message.folder === 'enviados' ? 'Enviados' : message.category === 'notificaciones' ? 'Notificaciones' : message.category === 'foros' ? 'Foros' : 'Recibidos'}</span>
              {linkedLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Origen: {linkedLabel}</span>
                </>
              )}
              {message.templateName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Plantilla: {message.templateName}</span>
                </>
              )}
              {typeof message.openRate === 'number' && message.folder === 'enviados' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Apertura {message.openRate}%</span>
                </>
              )}
              {message.labelIds.map((id) => {
                const lbl = labels.find((l) => l.id === id);
                if (!lbl) return null;
                return (
                  <React.Fragment key={id}>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => onToggleLabel(id)}
                      className="inline-flex items-center gap-1 hover:text-rose-500 cursor-pointer"
                      title="Quitar etiqueta"
                    >
                      <span
                        className="w-2 h-2 rounded-full inline-block"
                        style={{ backgroundColor: lbl.color }}
                      />
                      <span>{lbl.name}</span>
                      <X className="w-3 h-3 opacity-60" />
                    </button>
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          <button type="button" onClick={onToggleStar} title="Destacar" className={iconBtnCls}>
            <Star
              className={`w-5 h-5 ${message.starred ? 'text-amber-400 fill-amber-400' : ''}`}
            />
          </button>
        </div>

        {officialPreview ? (
          <div className="max-w-3xl rounded-2xl overflow-hidden border border-slate-200 bg-white text-slate-900 shadow-lg">
            <div className="px-5 py-3 bg-[#F3F5F8] border-b border-slate-200 flex items-center justify-between text-xs text-slate-500">
              <span className="font-mono">Vista Previa del Correo</span>
              <span>{formattedFullDate}</span>
            </div>
            <div className="px-6 py-4 border-b border-slate-100 space-y-1 text-xs">
              <div className="flex gap-3">
                <span className="w-12 text-slate-400 shrink-0">De:</span>
                <span className="font-semibold text-slate-900">
                  {message.fromName} &lt;{message.fromEmail}&gt;
                </span>
              </div>
              <div className="flex gap-3">
                <span className="w-12 text-slate-400 shrink-0">Para:</span>
                <span className="text-slate-700">
                  {message.to}
                  {message.cc ? ` · Cc: ${message.cc}` : ''}
                </span>
              </div>
              <div className="flex gap-3">
                <span className="w-12 text-slate-400 shrink-0">Asunto:</span>
                <span className="font-bold text-[#0B57D0]">{message.subject}</span>
              </div>
            </div>
            <div className="p-6 sm:p-8 space-y-5">
              <div className="rounded-xl bg-[#0B57D0] text-white px-5 py-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center font-bold text-sm shrink-0">
                    {instInitials}
                  </div>
                  <span className="font-bold text-sm tracking-wide uppercase truncate">
                    {instName}
                  </span>
                </div>
                <span className="text-[11px] font-semibold tracking-wider uppercase opacity-90 shrink-0">
                  Oficial
                </span>
              </div>
              <div className="text-[14px] leading-relaxed text-slate-700 whitespace-pre-line max-w-prose">
                {message.body}
              </div>
              {message.attachments && message.attachments.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {message.attachments.map((att) => (
                    <div
                      key={att.id}
                      className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50"
                    >
                      {att.kind === 'video' ? (
                        <video src={att.dataUrl} controls className="w-full h-36 object-cover bg-black" />
                      ) : (
                        <img
                          src={att.dataUrl}
                          alt={att.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-36 object-cover"
                        />
                      )}
                      <p className="px-2.5 py-1.5 text-[11px] text-slate-500 truncate">{att.name}</p>
                    </div>
                  ))}
                </div>
              )}
              {message.sourceEntityId && (
                <MediaAttachmentGallery entityId={message.sourceEntityId} compact />
              )}
            </div>
          </div>
        ) : (
        <article className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#0B57D0] text-white font-semibold text-sm flex items-center justify-center shrink-0">
                {getInitials(message.fromName)}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-1.5 text-sm">
                  <span className="font-semibold truncate">{message.fromName}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    &lt;{message.fromEmail}&gt;
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  para {message.to}
                  {message.cc ? ` · cc ${message.cc}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
              <span>{formattedFullDate}</span>
              <button
                type="button"
                onClick={() => setQuickReplyOpen(true)}
                title="Responder"
                className={`${iconBtnCls} print:hidden`}
              >
                <CornerUpLeft className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="pl-0 sm:pl-[52px] space-y-4">
            <div className="text-[14px] leading-relaxed whitespace-pre-line max-w-[75ch]">
              {message.body}
            </div>

            {/* Embedded attachments */}
            {message.attachments && message.attachments.length > 0 && (
              <div className="space-y-2 pt-2">
                <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                  <Paperclip className="w-3.5 h-3.5" />
                  <span className="tabular-nums">{message.attachments.length} archivo(s) adjunto(s)</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-w-2xl">
                  {message.attachments.map((att) => (
                    <div
                      key={att.id}
                      className={`rounded-xl overflow-hidden border ${
                        isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'
                      }`}
                    >
                      {att.kind === 'video' ? (
                        <video src={att.dataUrl} controls className="w-full h-36 object-cover bg-black" />
                      ) : (
                        <img
                          src={att.dataUrl}
                          alt={att.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-36 object-cover"
                        />
                      )}
                      <p className="px-2.5 py-1.5 text-[11px] text-slate-500 truncate">
                        {att.name}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {message.sourceEntityId && <MediaAttachmentGallery entityId={message.sourceEntityId} compact />}
          </div>
        </article>
        )}

        {/* Replies Thread */}
        {message.replies.map((r) => (
          <article
            key={r.id}
            className={`pt-5 border-t space-y-3 ${
              isDark ? 'border-white/10' : 'border-slate-200/80'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-emerald-600 text-white font-semibold text-xs flex items-center justify-center shrink-0">
                  {getInitials(r.fromName)}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-1.5 text-sm">
                    <span className="font-semibold">{r.fromName}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      &lt;{r.fromEmail}&gt;
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">para {r.to}</p>
                </div>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {new Date(r.sentAtISO).toLocaleString('es-AR', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
            <div className="pl-0 sm:pl-12 space-y-2">
              <div className="text-[14px] leading-relaxed whitespace-pre-line max-w-[75ch]">
                {r.body}
              </div>
              {r.attachments && r.attachments.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-xl pt-1">
                  {r.attachments.map((att) => (
                    <div
                      key={att.id}
                      className={`rounded-xl overflow-hidden border ${
                        isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'
                      }`}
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
          </article>
        ))}

        {/* Quick Reply Box or Action Buttons */}
        <div className="pl-0 sm:pl-[52px] pt-2 print:hidden">
          {quickReplyOpen ? (
            <form
              onSubmit={handleSendQuickReply}
              className={`rounded-2xl border p-4 space-y-3 shadow-sm ${
                isDark ? 'bg-[#171F2E] border-white/15' : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>
                  Respondiendo como <strong className="text-slate-900 dark:text-slate-100">{userName}</strong> &lt;{userEmail}&gt; → {message.fromEmail}
                </span>
                <button
                  type="button"
                  onClick={() => setQuickReplyOpen(false)}
                  className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <textarea
                rows={4}
                autoFocus
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Escribí tu respuesta…"
                className="w-full bg-transparent outline-none text-sm leading-relaxed resize-y"
              />
              <MediaAttachmentUploader
                attachments={replyAttachments}
                onChange={setReplyAttachments}
                label="Adjuntar archivo opcional"
                compact
                isDark={isDark}
              />
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Enviar respuesta</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenReplyModal(false)}
                  className="text-xs text-slate-500 hover:text-blue-600 cursor-pointer"
                >
                  Abrir en ventana completa
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setQuickReplyOpen(true)}
                className={`px-4 py-2 rounded-full border text-xs font-medium inline-flex items-center gap-2 cursor-pointer transition-colors ${
                  isDark
                    ? 'border-white/20 hover:bg-white/10 text-slate-100'
                    : 'border-slate-300 hover:bg-slate-100 text-slate-800'
                }`}
              >
                <CornerUpLeft className="w-3.5 h-3.5" />
                <span>Responder</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenReplyModal(true)}
                className={`px-4 py-2 rounded-full border text-xs font-medium inline-flex items-center gap-2 cursor-pointer transition-colors ${
                  isDark
                    ? 'border-white/20 hover:bg-white/10 text-slate-100'
                    : 'border-slate-300 hover:bg-slate-100 text-slate-800'
                }`}
              >
                <CornerUpRight className="w-3.5 h-3.5" />
                <span>Responder a todos</span>
              </button>
              <button
                type="button"
                onClick={onOpenForwardModal}
                className={`px-4 py-2 rounded-full border text-xs font-medium inline-flex items-center gap-2 cursor-pointer transition-colors ${
                  isDark
                    ? 'border-white/20 hover:bg-white/10 text-slate-100'
                    : 'border-slate-300 hover:bg-slate-100 text-slate-800'
                }`}
              >
                <Forward className="w-3.5 h-3.5" />
                <span>Reenviar</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
