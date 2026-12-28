import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  Eye,
  FileDown,
  Film,
  Image as ImageIcon,
  Mail,
  Printer,
  Send,
} from 'lucide-react';
import {
  AudienceSegment,
  ComunidadStoreState,
  OfficialEmailRecord,
} from '../../../lib/comunidadUtils';
import {
  GmailDocumentExportData,
  exportGmailDocumentPdf,
  exportGmailDocumentWord,
  printGmailDocument,
} from '../../../lib/gmailExporters';
import { GMAIL_AUDIENCE_COUNTS } from '../../../lib/gmailService';
import { MediaAttachment, saveEntityMedia } from '../../../lib/mediaUtils';
import { MediaAttachmentUploader } from '../../MediaAttachmentUploader';
import { useSportPro } from '../../../context/SportProContext';

export interface OfficialTemplate {
  id: string;
  kicker: string;
  requiresSignature: boolean;
  name: string;
  description: string;
  ctaLabel: string;
  buildSubject: (instCode: string) => string;
  buildBody: (instName: string, rubro: string, address: string) => string;
}

export const OFFICIAL_TEMPLATES: OfficialTemplate[] = [
  {
    id: 'convocatoria',
    kicker: 'CONVOCATORIA · FIRMA REQUERIDA',
    requiresSignature: true,
    name: 'Convocatoria Oficial a Competencia',
    description:
      'Notificación oficial para atletas y familias con fecha, sede, uniforme y normas de viaje.',
    ctaLabel: 'Confirmar Asistencia y Deslinde Digital',
    buildSubject: (code) => `CONVOCATORIA OFICIAL: Copa Regional – ${code}`,
    buildBody: (instName, rubro, address) =>
      `Estimado/a deportista y familia:\n\nPor medio de la presente, la Dirección Técnica de ${instName} notifica formalmente la convocatoria para disputar el encuentro correspondiente a Copa Regional de Honor 2026.\n\nDETALLES DE LA CONVOCATORIA:\n• Disciplina: ${rubro}\n• Fecha: Sábado 17 de Octubre, 2026\n• Hora de citación: 16:00 horas\n• Lugar de encuentro: ${address}\n• Indumentaria reglamentaria: Uniforme Oficial de Competencia (Kit Principal).\n\nRecordamos portar su Carnet Deportivo Digital y documento de identidad en regla.\n\nAtentamente,\nDirección Deportiva y Cuerpo Técnico\n${instName}\nPlataforma Institucional SportPro`,
  },
  {
    id: 'rendimiento',
    kicker: 'RENDIMIENTO',
    requiresSignature: false,
    name: 'Informe Técnico Mensual de Rendimiento',
    description:
      'Reporte periódico con métricas de asistencia, evolución física y recomendaciones del preparador.',
    ctaLabel: 'Abrir Ficha Biométrica Completa',
    buildSubject: (code) => `INFORME TÉCNICO MENSUAL: Evolución y Carga – ${code}`,
    buildBody: (instName, rubro) =>
      `Estimado/a deportista y familia:\n\nCompartimos el resumen técnico-físico correspondiente al último microciclo de evaluación en ${instName}.\n\nINDICADORES DEL PERÍODO:\n• Área / Disciplina: ${rubro}\n• Asistencia a sesiones: 94% de cumplimiento\n• Carga aguda / crónica (ACWR): Rango óptimo (1.08)\n• Observación metodológica: Mejora sostenida en velocidad de reacción y transición defensiva.\n\nLas recomendaciones individuales se encuentran disponibles en el Portal del Deportista.\n\nAtentamente,\nDepartamento de Ciencias del Deporte\n${instName}`,
  },
  {
    id: 'pago',
    kicker: 'PAGO',
    requiresSignature: false,
    name: 'Recordatorio Administrativo de Afiliación',
    description:
      'Aviso administrativo sobre el estado de la cuota de federación o entrenamiento mensual.',
    ctaLabel: 'Regularizar Cuota o Descargar Comprobante',
    buildSubject: (code) => `AVISO ADMINISTRATIVO: Cuota Social y Federativa – ${code}`,
    buildBody: (instName) =>
      `Estimado/a socio/a y grupo familiar:\n\nLe recordamos que el vencimiento de la cuota mensual de afiliación y actividad deportiva en ${instName} opera el día 10 del mes en curso.\n\nDETALLE DE GESTIÓN:\n• Modalidades habilitadas: Transferencia bancaria, débito automático o QR desde Tesorería\n• Bonificación grupo familiar: 15% vigente con padrón al día\n• Acreditación inmediata en su credencial digital SmartQR.\n\nSi ya efectuó el pago en las últimas 24 horas, por favor desestime este aviso.\n\nAtentamente,\nAdministración y Tesorería\n${instName}`,
  },
  {
    id: 'bienvenida',
    kicker: 'BIENVENIDA · FIRMA REQUERIDA',
    requiresSignature: true,
    name: 'Bienvenida Oficial al Club Deportivo',
    description:
      'Mensaje institucional de bienvenida con entrega de código de deportista y credenciales.',
    ctaLabel: 'Activar Credencial SmartQR y Ficha Médica',
    buildSubject: (code) => `BIENVENIDA OFICIAL AL CLUB: Credenciales Activas – ${code}`,
    buildBody: (instName, rubro, address) =>
      `¡Bienvenido/a a ${instName}!\n\nNos complace confirmar su alta oficial en el padrón de nuestra institución para la disciplina ${rubro}.\n\nPRIMEROS PASOS:\n• Sede de entrenamientos: ${address}\n• Credencial Digital: Ya habilitada con acceso por código QR personal\n• Documentación inicial: Completar ficha médica y autorización de actividades antes de la primera práctica.\n\nTodo nuestro equipo técnico y administrativo queda a disposición para acompañarlo.\n\nAtentamente,\nComisión Directiva y Secretaría\n${instName}`,
  },
];

interface GmailOfficialTemplateViewProps {
  store: ComunidadStoreState;
  updateStore: (updater: (prev: ComunidadStoreState) => ComunidadStoreState) => void;
  onSync: (title: string, subtitle: string, metric?: string) => void;
  onToast: (msg: string) => void;
  isDark: boolean;
  onBackToInbox: () => void;
  embedded?: boolean;
  onSentMirror?: (payload: {
    id: string;
    to: string;
    subject: string;
    body: string;
    templateName: string;
    segment: AudienceSegment;
    recipientCount: number;
    attachments: MediaAttachment[];
  }) => void;
}

export const GmailOfficialTemplateView: React.FC<GmailOfficialTemplateViewProps> = ({
  store,
  updateStore,
  onSync,
  onToast,
  isDark,
  onBackToInbox,
  embedded = false,
  onSentMirror,
}) => {
  const { activeInstitution, user } = useSportPro();

  const instName = activeInstitution.name || 'Institución Deportiva';
  const instCode = activeInstitution.code || activeInstitution.crestInitials || 'SP';
  const instInitials = (activeInstitution.crestInitials || instCode || 'SP').slice(0, 3).toUpperCase();
  const instRubro = activeInstitution.rubro || 'Deporte General';
  const instAddress = activeInstitution.address || 'Complejo Deportivo Central';
  const senderEmail = `${instCode.toLowerCase().replace(/[^a-z0-9]/g, '') || 'club'}@sportpro.oficial`;

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(OFFICIAL_TEMPLATES[0].id);
  const [recipientInput, setRecipientInput] = useState<string>('');
  const [audienceSegment, setAudienceSegment] = useState<AudienceSegment | 'Personalizado'>('Personalizado');
  const [mailSubject, setMailSubject] = useState<string>(() =>
    OFFICIAL_TEMPLATES[0].buildSubject(instCode)
  );
  const [mailBody, setMailBody] = useState<string>(() =>
    OFFICIAL_TEMPLATES[0].buildBody(instName, instRubro, instAddress)
  );
  const [editMode, setEditMode] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [attachments, setAttachments] = useState<MediaAttachment[]>([]);
  const [exportingWord, setExportingWord] = useState(false);

  const activeTemplate = useMemo(
    () => OFFICIAL_TEMPLATES.find((t) => t.id === selectedTemplateId) ?? OFFICIAL_TEMPLATES[0],
    [selectedTemplateId]
  );

  const selectTemplate = (tpl: OfficialTemplate) => {
    setSelectedTemplateId(tpl.id);
    setMailSubject(tpl.buildSubject(instCode));
    setMailBody(tpl.buildBody(instName, instRubro, instAddress));
  };

  const resolvedRecipientDisplay =
    audienceSegment === 'Personalizado'
      ? recipientInput.trim() || 'destinatario@institucion.com'
      : `${audienceSegment} (${GMAIL_AUDIENCE_COUNTS[audienceSegment]} destinatarios)`;

  const handleCopyText = async () => {
    const fullText = `De: ${instName} <${senderEmail}>\nPara: ${resolvedRecipientDisplay}\nAsunto: ${mailSubject}\n\n${mailBody}`;
    try {
      await navigator.clipboard.writeText(fullText);
      onToast('Texto completo del comunicado copiado al portapapeles.');
    } catch {
      onToast('No se pudo acceder al portapapeles.');
    }
  };

  const buildExportData = (): GmailDocumentExportData => ({
    instName,
    instInitials,
    fromName: instName,
    fromEmail: senderEmail,
    to: resolvedRecipientDisplay,
    subject: mailSubject.trim() || '(Sin asunto)',
    body: mailBody.trim() || '(Sin contenido)',
    templateName: activeTemplate.name,
    attachmentNames: attachments.map((a) => a.name),
    badgeLabel: 'Oficial',
  });

  const handlePrint = () => {
    try {
      onToast('Preparando impresión...');
      printGmailDocument(buildExportData());
    } catch {
      onToast('No se pudo preparar la impresión.');
    }
  };

  const handleExportPdf = () => {
    try {
      exportGmailDocumentPdf(buildExportData());
      onToast('Descargando PDF...');
    } catch {
      onToast('No se pudo generar el PDF.');
    }
  };

  const handleExportWord = async () => {
    if (exportingWord) return;
    setExportingWord(true);
    try {
      await exportGmailDocumentWord(buildExportData());
      onToast('Descargando Word...');
    } catch {
      onToast('No se pudo generar el archivo Word.');
    } finally {
      setExportingWord(false);
    }
  };

  const handleSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mailSubject.trim() || !mailBody.trim()) return;

    const seg: AudienceSegment =
      audienceSegment === 'Personalizado' ? 'Todos' : audienceSegment;
    const count =
      audienceSegment === 'Personalizado' && recipientInput.trim()
        ? 1
        : GMAIL_AUDIENCE_COUNTS[seg];

    const newId = `mail_${Date.now()}`;
    const newMail: OfficialEmailRecord = {
      id: newId,
      subject: mailSubject.trim(),
      templateName: activeTemplate.name,
      segment: seg,
      recipientCount: count,
      body: mailBody.trim(),
      sentAt: new Date().toLocaleString('es-AR', { hour12: false }).slice(0, 16),
      openRate: 100,
      status: 'Enviado',
    };

    if (attachments.length > 0) {
      saveEntityMedia(newId, attachments);
    }

    updateStore((prev) => ({ ...prev, emails: [newMail, ...prev.emails] }));
    onSentMirror?.({
      id: newId,
      to: resolvedRecipientDisplay,
      subject: newMail.subject,
      body: newMail.body,
      templateName: activeTemplate.name,
      segment: seg,
      recipientCount: count,
      attachments,
    });
    onSync(
      `Email Oficial: ${newMail.subject}`,
      `${resolvedRecipientDisplay} · ${count} envío(s)`,
      'Enviado'
    );
    onToast(
      count === 1
        ? `Correo oficial enviado a ${recipientInput.trim()}.`
        : `Campaña oficial enviada a ${count} destinatarios (${seg}).`
    );
  };

  const cardBg = isDark
    ? 'sp-neon-card text-slate-100'
    : 'rounded-2xl border bg-white border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100 placeholder-slate-500 focus:border-blue-500/50'
    : 'bg-slate-50 border-slate-200/80 text-slate-900 placeholder-slate-400 focus:border-blue-500/50';

  return (
    <div
      className={
        embedded
          ? `flex-1 min-h-0 overflow-y-auto rounded-2xl border p-4 sm:p-5 space-y-5 ${
              isDark
                ? 'bg-[#121824] text-slate-100 border-white/10'
                : 'bg-white/94 backdrop-blur-md text-slate-900 border-white/70 shadow-xl'
            }`
          : 'space-y-5'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToInbox}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors shrink-0 ${
              isDark
                ? 'border-white/10 bg-white/5 hover:bg-white/10 text-slate-100'
                : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Bandeja</span>
          </button>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
            Plantillas Oficiales y Vista Previa del Correo
          </span>
        </div>
        <span className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:inline">
          Vinculado en vivo a Enviados
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-4 print:hidden">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
              Plantillas Oficiales ({OFFICIAL_TEMPLATES.length})
            </h2>
            <span className="text-[11px] font-mono text-slate-500">
              {user?.displayName || 'Redacción'}
            </span>
          </div>

          <div className="space-y-2.5">
            {OFFICIAL_TEMPLATES.map((tpl) => {
              const selected = tpl.id === selectedTemplateId;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => selectTemplate(tpl)}
                  style={{ '--neon-accent': selected ? '#2563EB' : '#3B7DDD' } as React.CSSProperties}
                  className={`w-full text-left p-4 transition-all cursor-pointer ${
                    selected
                      ? isDark
                        ? 'sp-neon-card bg-[#182032] ring-1 ring-blue-500/40'
                        : 'rounded-2xl border bg-blue-50/70 border-blue-500 ring-1 ring-blue-500/20 shadow-[var(--sp-card-shadow)]'
                      : `${cardBg} hover:border-slate-300 dark:hover:border-white/20`
                  }`}
                >
                  <p className="text-[11px] font-semibold tracking-wide text-blue-600 dark:text-blue-400">
                    {tpl.kicker}
                  </p>
                  <p className="text-sm font-bold mt-1 leading-snug">{tpl.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {tpl.description}
                  </p>
                </button>
              );
            })}
          </div>

          <div style={{ '--neon-accent': '#735EC2' } as React.CSSProperties} className={`p-4 space-y-3 ${cardBg}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold min-w-0">
                <ImageIcon className="w-4 h-4 text-blue-500 shrink-0" />
                <Film className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="truncate">Importar Imágenes y Videos</span>
              </div>
              <button
                type="button"
                onClick={() => setMediaOpen((v) => !v)}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                {mediaOpen ? 'Ocultar' : `Adjuntar (${attachments.length})`}
              </button>
            </div>

            {mediaOpen && (
              <MediaAttachmentUploader
                attachments={attachments}
                onChange={setAttachments}
                label="Adjuntar archivos al cuerpo del correo"
                compact
                isDark={isDark}
              />
            )}
          </div>

          <form onSubmit={handleSendEmail} style={{ '--neon-accent': '#2563EB' } as React.CSSProperties} className={`p-4 space-y-3.5 ${cardBg}`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold">Despacho de Comunicado</h3>
              <select
                value={audienceSegment}
                onChange={(e) =>
                  setAudienceSegment(e.target.value as AudienceSegment | 'Personalizado')
                }
                aria-label="Segmento de audiencia"
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium outline-none ${inputCls}`}
              >
                <option value="Personalizado">Email individual</option>
                {(Object.keys(GMAIL_AUDIENCE_COUNTS) as AudienceSegment[]).map((seg) => (
                  <option key={seg} value={seg}>
                    {seg} ({GMAIL_AUDIENCE_COUNTS[seg]})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-slate-500 dark:text-slate-400">
                Destinatario (Atleta / Familiar / Staff)
              </label>
              <input
                type="text"
                value={recipientInput}
                onChange={(e) => {
                  setRecipientInput(e.target.value);
                  if (audienceSegment !== 'Personalizado') setAudienceSegment('Personalizado');
                }}
                placeholder="correo@ejemplo.com"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs outline-none ${inputCls}`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => void handleCopyText()}
                className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                  isDark
                    ? 'border-white/15 bg-[#182032] hover:bg-white/10 text-slate-200'
                    : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800'
                }`}
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copiar Texto</span>
              </button>

              <button
                type="submit"
                className="py-2.5 px-3 rounded-xl bg-[#0B57D0] hover:bg-[#0842A0] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Enviar Correo</span>
              </button>
            </div>
          </form>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-white/15 bg-white text-slate-900 shadow-lg">
            <div className="px-4 py-3 bg-[#F3F5F8] border-b border-slate-200 flex items-center justify-between gap-3">
              <span className="text-xs font-mono text-slate-600">Vista Previa del Correo</span>
              <div className="flex items-center gap-3 print:hidden">
                <button
                  type="button"
                  onClick={() => setEditMode((v) => !v)}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-950 flex items-center gap-1 cursor-pointer"
                >
                  {editMode ? (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Ver resultado</span>
                    </>
                  ) : (
                    <>
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar contenido</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-950 flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-950 flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleExportWord()}
                  disabled={exportingWord}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-950 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>{exportingWord ? 'Generando...' : 'Word'}</span>
                </button>
              </div>
            </div>

            <div className="px-6 py-4 border-b border-slate-100 space-y-1.5 text-xs bg-white">
              <div className="flex items-baseline gap-4">
                <span className="w-12 text-slate-400 shrink-0">De:</span>
                <span className="font-semibold text-slate-900">
                  {instName} &lt;{senderEmail}&gt;
                </span>
              </div>
              <div className="flex items-baseline gap-4">
                <span className="w-12 text-slate-400 shrink-0">Para:</span>
                <span className="text-slate-700">{resolvedRecipientDisplay}</span>
              </div>
              <div className="flex items-baseline gap-4">
                <span className="w-12 text-slate-400 shrink-0">Asunto:</span>
                {editMode ? (
                  <input
                    type="text"
                    value={mailSubject}
                    onChange={(e) => setMailSubject(e.target.value)}
                    className="flex-1 px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-bold text-[#0B57D0] bg-slate-50 outline-none"
                  />
                ) : (
                  <span className="font-bold text-[#0B57D0]">{mailSubject}</span>
                )}
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6 bg-white">
              <div className="rounded-xl bg-[#0B57D0] text-white px-5 py-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center font-bold text-sm shrink-0">
                    {instInitials}
                  </div>
                  <span className="font-bold text-sm tracking-wide uppercase truncate">
                    {instName}
                  </span>
                </div>
                <span className="text-[11px] font-semibold tracking-wider uppercase shrink-0 opacity-90">
                  Oficial
                </span>
              </div>

              {editMode ? (
                <textarea
                  rows={12}
                  value={mailBody}
                  onChange={(e) => setMailBody(e.target.value)}
                  className="w-full p-4 rounded-xl border border-slate-300 bg-slate-50 text-sm leading-relaxed text-slate-800 outline-none"
                />
              ) : (
                <div className="text-[13.5px] leading-relaxed text-slate-700 whitespace-pre-line max-w-prose">
                  {mailBody}
                </div>
              )}

              {attachments.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50"
                    >
                      {att.kind === 'video' ? (
                        <video src={att.dataUrl} controls className="w-full h-40 object-cover bg-black" />
                      ) : (
                        <img
                          src={att.dataUrl}
                          alt={att.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-40 object-cover"
                        />
                      )}
                      <p className="px-3 py-1.5 text-[11px] text-slate-500 truncate">{att.name}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() =>
                    onToast(`Acción "${activeTemplate.ctaLabel}" registrada en vista previa.`)
                  }
                  className="px-5 py-2.5 rounded-xl bg-[#0B57D0] hover:bg-[#0842A0] text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  {activeTemplate.ctaLabel}
                </button>
                <span className="text-[11px] text-slate-400">
                  {activeTemplate.requiresSignature ? 'Requiere acuse digital' : 'Comunicación informativa'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties} className={`p-5 space-y-3 ${cardBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-white/[0.08] pb-3">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#0B57D0]" />
            <h3 className="text-sm font-display font-bold">Historial de Correos Oficiales Enviados</h3>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {store.emails.length} campañas emitidas
          </span>
        </div>

        {store.emails.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            Aún no hay campañas enviadas desde plantillas oficiales.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {store.emails.map((m) => (
              <div
                key={m.id}
                className={`p-4 rounded-xl border space-y-1.5 ${
                  isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-200/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold truncate">{m.subject}</span>
                  <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 shrink-0">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{m.status}</span>
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{m.body}</p>
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 pt-1">
                  <span>
                    {m.segment} · {m.recipientCount} envíos
                  </span>
                  <span>
                    Apertura {m.openRate}% · {m.sentAt}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
