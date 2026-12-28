import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  CalendarPlus,
  CheckCircle2,
  FileText,
  ImagePlus,
  Loader2,
  MapPin,
  Megaphone,
  Pin,
  Plus,
  Smile,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import {
  FeedAudienceSegment,
  FeedMediaItem,
  FeedPost,
  FeedPostBackground,
  FeedPostType,
  FeedPostUrgency,
} from '../../../types/sportpro';
import {
  FEED_BACKGROUNDS,
  FEED_SEGMENTS,
  canStaffPublishOfficial,
  formatBytesCompact,
  uploadFeedFileWithProgress,
} from '../../../lib/feedService';

interface NoticiasComposerModalProps {
  institutionId: string;
  currentUserId: string;
  currentUserName: string;
  currentUserRole: string;
  currentUserAvatar?: string;
  isDark: boolean;
  editingPost?: FeedPost | null;
  forceOpenMode?: FeedPostType | null;
  onCloseForceOpen?: () => void;
  onSavePost: (payload: Partial<FeedPost>) => Promise<void>;
}

const FEELING_PRESETS = [
  'En el predio',
  'Día de partido',
  'Entrenamiento',
  'Jornada médica',
  'Orgullo del club',
  'Comunicado oficial',
];

export const NoticiasComposerBox: React.FC<NoticiasComposerModalProps> = ({
  institutionId,
  currentUserId,
  currentUserName,
  currentUserRole,
  currentUserAvatar,
  isDark,
  editingPost,
  forceOpenMode,
  onCloseForceOpen,
  onSavePost,
}) => {
  const isStaff = canStaffPublishOfficial(currentUserRole);
  const [modalOpen, setModalOpen] = useState(false);

  const [postType, setPostType] = useState<FeedPostType>('novedad');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audienceSegment, setAudienceSegment] = useState<FeedAudienceSegment>('Todos');
  const [urgency, setUrgency] = useState<FeedPostUrgency>('Normal');
  const [backgroundStyle, setBackgroundStyle] = useState<FeedPostBackground>('none');
  const [feelingOrTag, setFeelingOrTag] = useState('');
  const [pinned, setPinned] = useState(false);
  const [requiresReadAck, setRequiresReadAck] = useState(false);
  const [media, setMedia] = useState<FeedMediaItem[]>([]);

  // Poll fields
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);

  // Event fields
  const [eventDateLabel, setEventDateLabel] = useState('');
  const [eventLocation, setEventLocation] = useState('');

  // Upload queue state
  const [uploadingName, setUploadingName] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cancelUploadRef = useRef<(() => void) | null>(null);

  const resetForm = (type: FeedPostType = 'novedad') => {
    setPostType(type);
    setTitle('');
    setBody('');
    setAudienceSegment('Todos');
    setUrgency(type === 'comunicado' ? 'Destacado' : 'Normal');
    setBackgroundStyle('none');
    setFeelingOrTag('');
    setPinned(false);
    setRequiresReadAck(type === 'comunicado');
    setMedia([]);
    setPollQuestion('');
    setPollOptions(['', '']);
    setEventDateLabel('');
    setEventLocation('');
    setErrorMsg(null);
  };

  useEffect(() => {
    if (editingPost) {
      setPostType(editingPost.postType);
      setTitle(editingPost.title || '');
      setBody(editingPost.body);
      setAudienceSegment(editingPost.audienceSegment);
      setUrgency(editingPost.urgency);
      setBackgroundStyle(editingPost.backgroundStyle || 'none');
      setFeelingOrTag(editingPost.feelingOrTag || '');
      setPinned(editingPost.pinned);
      setRequiresReadAck(editingPost.requiresReadAck);
      setMedia(editingPost.media || []);
      if (editingPost.poll) {
        setPollQuestion(editingPost.poll.question);
        setPollOptions(editingPost.poll.options.map((o) => o.label));
      } else {
        setPollQuestion('');
        setPollOptions(['', '']);
      }
      if (editingPost.eventMeta) {
        setEventDateLabel(editingPost.eventMeta.dateLabel);
        setEventLocation(editingPost.eventMeta.location);
      } else {
        setEventDateLabel('');
        setEventLocation('');
      }
      setErrorMsg(null);
      setModalOpen(true);
    }
  }, [editingPost]);

  useEffect(() => {
    if (forceOpenMode) {
      resetForm(forceOpenMode);
      setModalOpen(true);
    }
  }, [forceOpenMode]);

  const openModalWithType = (type: FeedPostType) => {
    resetForm(type);
    setModalOpen(true);
  };

  const closeModal = () => {
    cancelUploadRef.current?.();
    setModalOpen(false);
    onCloseForceOpen?.();
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setErrorMsg(null);

    for (const file of files) {
      if (media.length >= 10) {
        setErrorMsg('Máximo 10 archivos adjuntos por publicación.');
        break;
      }
      setUploadingName(file.name);
      setUploadProgress(0);
      const ctrl = uploadFeedFileWithProgress(institutionId, file, (pct) => setUploadProgress(pct));
      cancelUploadRef.current = ctrl.cancel;
      try {
        const uploaded = await ctrl.promise;
        setMedia((prev) => [...prev, uploaded]);
        setBackgroundStyle('none');
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Error subiendo archivo.');
      } finally {
        setUploadingName(null);
        setUploadProgress(0);
        cancelUploadRef.current = null;
      }
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanOptions = pollOptions.map((o) => o.trim()).filter(Boolean);
    if (postType === 'encuesta' && (!pollQuestion.trim() || cleanOptions.length < 2)) {
      setErrorMsg('La encuesta necesita una pregunta y al menos 2 opciones.');
      return;
    }
    if (!body.trim() && media.length === 0 && postType !== 'encuesta') {
      setErrorMsg('Escribí un mensaje o adjuntá una foto, video o documento.');
      return;
    }

    setSaving(true);
    try {
      const payload: Partial<FeedPost> = {
        ...(editingPost ? { id: editingPost.id } : {}),
        institutionId,
        authorUid: editingPost?.authorUid ?? currentUserId,
        authorName: editingPost?.authorName ?? currentUserName,
        authorRole: editingPost?.authorRole ?? currentUserRole,
        authorAvatarUrl: editingPost?.authorAvatarUrl ?? currentUserAvatar,
        postType,
        audienceSegment,
        urgency: isStaff ? urgency : 'Normal',
        title: title.trim() || undefined,
        body: body.trim() || (postType === 'encuesta' ? pollQuestion.trim() : ''),
        backgroundStyle: media.length === 0 && postType === 'novedad' ? backgroundStyle : 'none',
        feelingOrTag: feelingOrTag.trim() || undefined,
        media,
        pinned: isStaff ? pinned : false,
        requiresReadAck: isStaff ? requiresReadAck : false,
        poll:
          postType === 'encuesta'
            ? {
                question: pollQuestion.trim(),
                closesAtISO: new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10),
                options: cleanOptions.map((label, idx) => ({
                  id: editingPost?.poll?.options[idx]?.id || `opt_${Date.now()}_${idx}`,
                  label,
                  voterUids: editingPost?.poll?.options[idx]?.voterUids ?? [],
                })),
              }
            : undefined,
        eventMeta:
          postType === 'evento'
            ? {
                dateLabel: eventDateLabel.trim() || 'Próxima fecha del club',
                location: eventLocation.trim() || 'Sede Principal',
                rsvpGoingUids: editingPost?.eventMeta?.rsvpGoingUids ?? [currentUserId],
                rsvpInterestedUids: editingPost?.eventMeta?.rsvpInterestedUids ?? [],
              }
            : undefined,
      };
      await onSavePost(payload);
      closeModal();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error guardando la publicación.');
    } finally {
      setSaving(false);
    }
  };

  const cardSurface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'rounded-2xl border bg-white border-slate-200/80 shadow-[var(--sp-card-shadow)]';
  const inputBg = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100 placeholder-slate-500'
    : 'bg-[#F0F2F5] border-slate-200/80 text-slate-900 placeholder-slate-500';
  const activeBgObj = FEED_BACKGROUNDS.find((b) => b.key === backgroundStyle);

  return (
    <>
      {/* Facebook-style "What's on your mind?" Inline Prompt Box */}
      <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`p-4 ${cardSurface} space-y-3`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#1877F2] text-white font-bold text-sm flex items-center justify-center shrink-0 overflow-hidden">
            {currentUserAvatar ? (
              <img src={currentUserAvatar} alt={currentUserName} className="w-full h-full object-cover" />
            ) : (
              currentUserName.charAt(0).toUpperCase()
            )}
          </div>
          <button
            type="button"
            onClick={() => openModalWithType('novedad')}
            className={`flex-1 text-left px-4 py-2.5 rounded-full text-sm transition cursor-pointer ${
              isDark
                ? 'bg-[#182032] hover:bg-[#1E293B] text-slate-300'
                : 'bg-[#F0F2F5] hover:bg-slate-200/80 text-slate-600'
            }`}
          >
            ¿Qué querés comunicar al club, {currentUserName.split(' ')[0]}?
          </button>
        </div>

        <div className="pt-2 border-t border-slate-200 dark:border-white/10 grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => openModalWithType('novedad')}
            className="py-2 px-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 text-xs font-semibold flex items-center justify-center gap-1.5 text-slate-600 dark:text-slate-300 cursor-pointer whitespace-nowrap"
          >
            <ImagePlus className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Foto / Video</span>
          </button>

          <button
            type="button"
            onClick={() => openModalWithType('encuesta')}
            className="py-2 px-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 text-xs font-semibold flex items-center justify-center gap-1.5 text-slate-600 dark:text-slate-300 cursor-pointer whitespace-nowrap"
          >
            <BarChart3 className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Encuesta</span>
          </button>

          <button
            type="button"
            onClick={() => openModalWithType(isStaff ? 'comunicado' : 'evento')}
            className="py-2 px-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 text-xs font-semibold flex items-center justify-center gap-1.5 text-slate-600 dark:text-slate-300 cursor-pointer whitespace-nowrap"
          >
            {isStaff ? (
              <>
                <Megaphone className="w-4 h-4 text-[#1877F2] shrink-0" />
                <span>Comunicado</span>
              </>
            ) : (
              <>
                <CalendarPlus className="w-4 h-4 text-rose-500 shrink-0" />
                <span>Evento</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Full Facebook-style Composer Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div
            className={`w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden my-auto ${
              isDark ? 'bg-[#121722] border-white/[0.12] text-slate-100' : 'bg-white border-slate-200/80 text-slate-900'
            }`}
          >
            {/* Modal Header */}
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
              <h3 className="text-base font-bold">
                {editingPost ? 'Editar publicación' : 'Crear publicación'}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
              {/* Author + Audience Row */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-full bg-[#1877F2] text-white font-bold flex items-center justify-center overflow-hidden">
                    {currentUserAvatar ? (
                      <img src={currentUserAvatar} alt={currentUserName} className="w-full h-full object-cover" />
                    ) : (
                      currentUserName.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-bold leading-tight">{currentUserName}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {currentUserRole}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={audienceSegment}
                    onChange={(e) => setAudienceSegment(e.target.value as FeedAudienceSegment)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold outline-none ${inputBg}`}
                  >
                    {FEED_SEGMENTS.map((seg) => (
                      <option key={seg} value={seg}>
                        Audiencia: {seg}
                      </option>
                    ))}
                  </select>

                  {isStaff && (
                    <select
                      value={urgency}
                      onChange={(e) => setUrgency(e.target.value as FeedPostUrgency)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold outline-none ${inputBg}`}
                    >
                      <option value="Normal">Prioridad Normal</option>
                      <option value="Destacado">Destacado</option>
                      <option value="Urgente">Urgente</option>
                    </select>
                  )}
                </div>
              </div>

              {/* Post Type Selector */}
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'novedad', label: 'Novedad' },
                    ...(isStaff ? [{ id: 'comunicado', label: 'Comunicado Oficial' }] : []),
                    { id: 'evento', label: 'Evento / Fecha' },
                    { id: 'encuesta', label: 'Encuesta' },
                    { id: 'logro', label: 'Reconocimiento' },
                  ] as Array<{ id: FeedPostType; label: string }>
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setPostType(t.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      postType === t.id
                        ? 'bg-[#1877F2] text-white'
                        : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Title for Official / Event / Achievement */}
              {(postType === 'comunicado' || postType === 'evento' || postType === 'logro' || title) && (
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={180}
                  placeholder={
                    postType === 'comunicado'
                      ? 'Título del comunicado oficial...'
                      : postType === 'evento'
                      ? 'Nombre del evento o jornada...'
                      : 'Titular breve (opcional)...'
                  }
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-semibold outline-none focus:ring-2 focus:ring-[#1877F2]/40 ${inputBg}`}
                />
              )}

              {/* Body or Facebook Colored Text Post */}
              {backgroundStyle !== 'none' && media.length === 0 && postType === 'novedad' ? (
                <div className={`rounded-2xl p-6 min-h-[170px] flex items-center justify-center ${activeBgObj?.cardClass}`}>
                  <textarea
                    rows={4}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    maxLength={600}
                    placeholder="Escribí un mensaje destacado para el club..."
                    className="w-full bg-transparent text-white placeholder-white/75 text-center text-lg font-bold outline-none resize-none"
                  />
                </div>
              ) : (
                <textarea
                  rows={4}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  maxLength={5000}
                  placeholder={`¿Qué querés compartir con ${audienceSegment.toLowerCase()}?`}
                  className={`w-full px-3.5 py-3 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-[#1877F2]/40 resize-y ${inputBg}`}
                />
              )}

              {/* Colored Background Swatches + Feeling Tag */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                {postType === 'novedad' && media.length === 0 ? (
                  <div className="flex items-center gap-1.5">
                    {FEED_BACKGROUNDS.map((bg) => (
                      <button
                        key={bg.key}
                        type="button"
                        onClick={() => setBackgroundStyle(bg.key)}
                        title={bg.label}
                        className={`w-6 h-6 rounded-lg ${bg.swatchClass} cursor-pointer ${
                          backgroundStyle === bg.key ? 'ring-2 ring-offset-2 ring-[#1877F2]' : 'opacity-80 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-1.5">
                  <Smile className="w-4 h-4 text-amber-500 shrink-0" />
                  <select
                    value={feelingOrTag}
                    onChange={(e) => setFeelingOrTag(e.target.value)}
                    className={`px-2.5 py-1 rounded-lg border text-xs outline-none ${inputBg}`}
                  >
                    <option value="">+ Etiqueta / Ubicación</option>
                    {FEELING_PRESETS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Event Builder */}
              {postType === 'evento' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03]">
                  <div className="flex items-center gap-2">
                    <CalendarPlus className="w-4 h-4 text-[#1877F2] shrink-0" />
                    <input
                      type="text"
                      value={eventDateLabel}
                      onChange={(e) => setEventDateLabel(e.target.value)}
                      placeholder="Fecha y hora (ej: Sábado 15:30 hs)"
                      className={`w-full px-3 py-2 rounded-lg border text-xs outline-none ${inputBg}`}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
                    <input
                      type="text"
                      value={eventLocation}
                      onChange={(e) => setEventLocation(e.target.value)}
                      placeholder="Lugar / Sede (ej: Cancha 1)"
                      className={`w-full px-3 py-2 rounded-lg border text-xs outline-none ${inputBg}`}
                    />
                  </div>
                </div>
              )}

              {/* Poll Builder */}
              {postType === 'encuesta' && (
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] space-y-2.5">
                  <p className="text-xs font-bold flex items-center gap-1.5">
                    <BarChart3 className="w-4 h-4 text-amber-500" />
                    <span>Opciones de votación</span>
                  </p>
                  <input
                    type="text"
                    value={pollQuestion}
                    onChange={(e) => setPollQuestion(e.target.value)}
                    placeholder="Pregunta de la encuesta..."
                    className={`w-full px-3 py-2 rounded-lg border text-xs font-semibold outline-none ${inputBg}`}
                  />
                  {pollOptions.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) =>
                          setPollOptions((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                        }
                        placeholder={`Opción ${idx + 1}`}
                        className={`flex-1 px-3 py-1.5 rounded-lg border text-xs outline-none ${inputBg}`}
                      />
                      {pollOptions.length > 2 && (
                        <button
                          type="button"
                          onClick={() => setPollOptions((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                  {pollOptions.length < 5 && (
                    <button
                      type="button"
                      onClick={() => setPollOptions((prev) => [...prev, ''])}
                      className="text-xs font-semibold text-[#1877F2] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Agregar opción</span>
                    </button>
                  )}
                </div>
              )}

              {/* Attached Media Previews */}
              {media.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {media.map((item) => (
                    <div
                      key={item.id}
                      className="relative rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden bg-slate-100 dark:bg-black/30"
                    >
                      {item.kind === 'image' ? (
                        <img src={item.url} alt={item.name} className="w-full h-24 object-cover" />
                      ) : item.kind === 'video' ? (
                        <div className="h-24 flex flex-col items-center justify-center p-2 text-center">
                          <Video className="w-6 h-6 text-[#1877F2]" />
                          <span className="text-[11px] truncate w-full mt-1">{item.name}</span>
                        </div>
                      ) : (
                        <div className="h-24 flex flex-col items-center justify-center p-2 text-center">
                          <FileText className="w-6 h-6 text-amber-500" />
                          <span className="text-[11px] font-medium truncate w-full mt-1">{item.name}</span>
                          <span className="text-[10px] text-slate-400">
                            {formatBytesCompact(item.sizeBytes)}
                          </span>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => setMedia((prev) => prev.filter((m) => m.id !== item.id))}
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-rose-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Upload Progress */}
              {uploadingName && (
                <div className="p-3 rounded-xl border border-[#1877F2]/30 bg-[#1877F2]/10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Loader2 className="w-4 h-4 text-[#1877F2] animate-spin shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold truncate">{uploadingName}</p>
                      <div className="h-1.5 rounded-full bg-white/30 mt-1 overflow-hidden">
                        <div
                          className="h-full bg-[#1877F2] transition-all"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => cancelUploadRef.current?.()}
                    className="text-xs font-semibold text-rose-500 hover:underline shrink-0 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              )}

              {/* Media Upload Bar & Staff Toggles */}
              <div className="p-3 rounded-xl border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
                    onChange={handleFilesSelected}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4 text-emerald-500" />
                    <span>Agregar fotos, videos o PDF</span>
                  </button>
                </div>

                {isStaff && (
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <label className="flex items-center gap-1.5 cursor-pointer font-medium">
                      <input
                        type="checkbox"
                        checked={pinned}
                        onChange={(e) => setPinned(e.target.checked)}
                        className="rounded accent-[#1877F2]"
                      />
                      <Pin className="w-3.5 h-3.5 text-amber-500" />
                      <span>Fijar arriba</span>
                    </label>

                    <label className="flex items-center gap-1.5 cursor-pointer font-medium">
                      <input
                        type="checkbox"
                        checked={requiresReadAck}
                        onChange={(e) => setRequiresReadAck(e.target.checked)}
                        className="rounded accent-[#1877F2]"
                      />
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Confirmar lectura</span>
                    </label>
                  </div>
                )}
              </div>

              {errorMsg && <p className="text-xs text-rose-500 font-medium">{errorMsg}</p>}

              <button
                type="submit"
                disabled={saving || Boolean(uploadingName)}
                className="w-full py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-50 text-white text-sm font-bold cursor-pointer transition"
              >
                {saving
                  ? 'Publicando...'
                  : editingPost
                  ? 'Guardar cambios'
                  : 'Publicar en Noticias Internas'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
