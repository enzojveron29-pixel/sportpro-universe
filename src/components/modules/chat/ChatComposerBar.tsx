import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  FileText,
  Film,
  Lock,
  Mic,
  Paperclip,
  Send,
  Smile,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  ChatAttachmentMeta,
  ChatConversation,
  ChatMessage,
} from '../../../types/sportpro';
import {
  formatFileSize,
  InstitutionalContact,
  UploadController,
  uploadChatFileWithProgress,
  validateChatFile,
} from '../../../lib/chatService';

const EMOJI_GROUPS: Record<string, string[]> = {
  Frecuentes: ['👍', '👏', '🔥', '❤️', '😂', '🙌', '✅', '⚽', '💪', '🏆', '👌', '🙏'],
  Deportes: ['⚽', '🏀', '🏐', '🎾', '🏋️', '🏃', '⏱️', '🥇', '🏅', '🎽', '🩺', '🩹'],
  Gestos: ['👋', '🤝', '✌️', '🤙', '🫡', '👀', '💡', '📌', '📣', '📅', '📄', '🚀'],
};

interface PendingFile {
  id: string;
  file: File;
  kind: 'image' | 'video' | 'audio' | 'document';
  previewUrl?: string;
  audioDurationSec?: number;
}

interface ChatComposerBarProps {
  institutionId: string;
  conversation: ChatConversation;
  canPost: boolean;
  contacts: InstitutionalContact[];
  replyTo: ChatMessage | null;
  editingMsg: ChatMessage | null;
  onCancelReply: () => void;
  onCancelEdit: () => void;
  onTypingChange: (isTyping: boolean) => void;
  onSendMessage: (payload: {
    body: string;
    attachment?: ChatAttachmentMeta;
    replyTo?: ChatMessage | null;
    mentions?: string[];
  }) => Promise<void>;
  onSaveEdit: (msgId: string, newBody: string) => Promise<void>;
}

export const ChatComposerBar: React.FC<ChatComposerBarProps> = ({
  institutionId,
  conversation,
  canPost,
  contacts,
  replyTo,
  editingMsg,
  onCancelReply,
  onCancelEdit,
  onTypingChange,
  onSendMessage,
  onSaveEdit,
}) => {
  const [text, setText] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{ name: string; pct: number } | null>(null);
  const activeUploadRef = useRef<UploadController | null>(null);

  // Voice recording state
  const [recording, setRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordStartMsRef = useRef<number>(0);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const docInputRef = useRef<HTMLInputElement | null>(null);
  const typingTimeoutRef = useRef<number | null>(null);

  // Pre-fill when editing message
  useEffect(() => {
    if (editingMsg) {
      setText(editingMsg.body);
      textareaRef.current?.focus();
    }
  }, [editingMsg]);

  // Auto-resize multiline textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [text]);

  // Cleanup object previews on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
    };
  }, []);

  // @mentions autocomplete
  const mentionQuery = useMemo(() => {
    const match = text.match(/(?:^|\s)@([a-zA-ZÀ-ÿ0-9_]{0,24})$/);
    return match ? match[1].toLowerCase() : null;
  }, [text]);

  const mentionCandidates = useMemo(() => {
    if (mentionQuery === null) return [];
    return contacts
      .filter((c) => c.displayName.toLowerCase().includes(mentionQuery))
      .slice(0, 5);
  }, [mentionQuery, contacts]);

  const insertMention = (contact: InstitutionalContact) => {
    setText((prev) => prev.replace(/(?:^|\s)@([a-zA-ZÀ-ÿ0-9_]{0,24})$/, (m) => {
      const leadingSpace = m.startsWith(' ') ? ' ' : '';
      return `${leadingSpace}@${contact.displayName} `;
    }));
    textareaRef.current?.focus();
  };

  const notifyTyping = (nextValue: string) => {
    const active = nextValue.trim().length > 0;
    onTypingChange(active);
    if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
    if (active) {
      typingTimeoutRef.current = window.setTimeout(() => {
        onTypingChange(false);
      }, 2400);
    }
  };

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    setAttachMenuOpen(false);
    setUploadError(null);
    const added: PendingFile[] = [];

    for (const file of files) {
      const check = validateChatFile(file);
      if (!check.valid) {
        setUploadError(check.error);
        continue;
      }
      const previewUrl =
        check.kind === 'image' || check.kind === 'video' ? URL.createObjectURL(file) : undefined;
      added.push({
        id: `pf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        file,
        kind: check.kind,
        previewUrl,
      });
    }
    if (added.length > 0) {
      setPendingFiles((prev) => [...prev, ...added].slice(0, 6));
    }
  };

  const removePendingFile = (id: string) => {
    setPendingFiles((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  };

  const startVoiceRecording = async () => {
    setUploadError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setUploadError('Tu navegador no soporta grabación de micrófono directa.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/ogg';
      const recorder = new MediaRecorder(stream, { mimeType });
      recordChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      recordStartMsRef.current = Date.now();
      setRecordSec(0);
      setRecording(true);
      recordTimerRef.current = window.setInterval(() => {
        setRecordSec(Math.floor((Date.now() - recordStartMsRef.current) / 1000));
      }, 300);
    } catch {
      setUploadError('Permiso de micrófono denegado o dispositivo no disponible.');
    }
  };

  const stopVoiceRecording = (shouldQueue: boolean) => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    const recorder = mediaRecorderRef.current;
    if (!recorder) {
      setRecording(false);
      return;
    }
    const durationSec = Math.max(1, Math.round((Date.now() - recordStartMsRef.current) / 1000));
    const originalOnStop = recorder.onstop;
    recorder.onstop = (ev) => {
      if (originalOnStop) originalOnStop.call(recorder, ev);
      if (shouldQueue && recordChunksRef.current.length > 0) {
        const mime = recorder.mimeType.split(';')[0] || 'audio/webm';
        const ext = mime.includes('ogg') ? 'ogg' : 'webm';
        const blob = new Blob(recordChunksRef.current, { type: mime });
        const audioFile = new File([blob], `nota_voz_${Date.now()}.${ext}`, { type: mime });
        setPendingFiles((prev) => [
          ...prev,
          {
            id: `voice_${Date.now()}`,
            file: audioFile,
            kind: 'audio',
            audioDurationSec: durationSec,
          },
        ]);
      }
      recordChunksRef.current = [];
    };
    recorder.stop();
    setRecording(false);
  };

  const cancelActiveUpload = () => {
    activeUploadRef.current?.cancel();
    activeUploadRef.current = null;
    setUploadProgress(null);
  };

  const handleSubmit = async () => {
    if (!canPost) return;
    setUploadError(null);

    if (editingMsg) {
      const trimmed = text.trim();
      if (!trimmed) return;
      await onSaveEdit(editingMsg.id, trimmed);
      setText('');
      onCancelEdit();
      onTypingChange(false);
      return;
    }

    const trimmed = text.trim();
    if (!trimmed && pendingFiles.length === 0) return;

    const mentionedUids = contacts
      .filter((c) => trimmed.toLowerCase().includes(`@${c.displayName.toLowerCase()}`))
      .map((c) => c.uid);

    // If pending files exist, upload each with real progress + cancel support
    if (pendingFiles.length > 0) {
      const filesSnapshot = [...pendingFiles];
      for (let i = 0; i < filesSnapshot.length; i += 1) {
        const item = filesSnapshot[i];
        setUploadProgress({ name: item.file.name, pct: 0 });
        const ctrl = uploadChatFileWithProgress(
          institutionId,
          conversation.id,
          item.file,
          (pct) => setUploadProgress({ name: item.file.name, pct }),
          item.audioDurationSec
        );
        activeUploadRef.current = ctrl;
        try {
          const uploadedMeta = await ctrl.promise;
          await onSendMessage({
            body: i === 0 ? trimmed : '',
            attachment: uploadedMeta,
            replyTo: i === 0 ? replyTo : null,
            mentions: i === 0 ? mentionedUids : [],
          });
          removePendingFile(item.id);
        } catch (err) {
          setUploadError(err instanceof Error ? err.message : 'Envío interrumpido.');
          setUploadProgress(null);
          activeUploadRef.current = null;
          return;
        }
      }
      activeUploadRef.current = null;
      setUploadProgress(null);
      setText('');
      onCancelReply();
      onTypingChange(false);
      return;
    }

    await onSendMessage({
      body: trimmed,
      replyTo,
      mentions: mentionedUids,
    });
    setText('');
    onCancelReply();
    onTypingChange(false);
  };

  if (!canPost) {
    return (
      <div className="px-4 py-3.5 bg-slate-100 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <Lock className="w-4 h-4 text-amber-500" />
        Solo los administradores pueden enviar mensajes en esta conversación.
      </div>
    );
  }

  return (
    <div className="bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 relative z-20">
      {/* Reply / Edit Context Strip */}
      {(replyTo || editingMsg) && (
        <div className="px-4 py-2 bg-white/90 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
          <div className="border-l-4 border-emerald-500 pl-2.5 min-w-0">
            <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 truncate">
              {editingMsg ? 'Editando tu mensaje' : `Respondiendo a ${replyTo?.senderName}`}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
              {editingMsg ? editingMsg.body : replyTo?.body || replyTo?.attachmentName || 'Adjunto'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (editingMsg) {
                onCancelEdit();
                setText('');
              } else {
                onCancelReply();
              }
            }}
            className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Pending File Previews */}
      {pendingFiles.length > 0 && (
        <div className="px-4 py-2.5 bg-white dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2.5 overflow-x-auto">
          {pendingFiles.map((pf) => (
            <div
              key={pf.id}
              className="relative shrink-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2 flex items-center gap-2 max-w-[220px]"
            >
              {pf.kind === 'image' && pf.previewUrl ? (
                <img
                  src={pf.previewUrl}
                  alt={pf.file.name}
                  className="w-11 h-11 rounded-lg object-cover shrink-0"
                />
              ) : pf.kind === 'video' ? (
                <Film className="w-7 h-7 text-sky-500 shrink-0" />
              ) : pf.kind === 'audio' ? (
                <Mic className="w-7 h-7 text-rose-500 shrink-0" />
              ) : (
                <FileText className="w-7 h-7 text-amber-500 shrink-0" />
              )}
              <div className="min-w-0 pr-4">
                <p className="text-[11px] font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {pf.file.name}
                </p>
                <p className="text-[10px] text-slate-500">
                  {pf.audioDurationSec ? `${pf.audioDurationSec}s · ` : ''}
                  {formatFileSize(pf.file.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => removePendingFile(pf.id)}
                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow cursor-pointer"
                title="Quitar archivo"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Active Upload Progress with Cancel */}
      {uploadProgress && (
        <div className="px-4 py-2 bg-emerald-50 dark:bg-emerald-500/10 border-b border-emerald-200 dark:border-emerald-500/30 flex items-center justify-between gap-3 text-xs">
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <span className="truncate font-medium text-emerald-800 dark:text-emerald-200">
                Subiendo {uploadProgress.name}...
              </span>
              <span className="font-bold text-emerald-700 dark:text-emerald-300">
                {uploadProgress.pct}%
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-emerald-200 dark:bg-emerald-900 overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all"
                style={{ width: `${uploadProgress.pct}%` }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={cancelActiveUpload}
            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold cursor-pointer"
          >
            Cancelar envío
          </button>
        </div>
      )}

      {uploadError && (
        <div className="px-4 py-1.5 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between">
          <span>{uploadError}</span>
          <button type="button" onClick={() => setUploadError(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* @Mentions Popup */}
      {mentionCandidates.length > 0 && (
        <div className="absolute bottom-full left-4 mb-2 w-72 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl py-1 z-30">
          <p className="px-3 py-1 text-[10px] font-semibold uppercase text-slate-400">Mencionar integrante</p>
          {mentionCandidates.map((c) => (
            <button
              key={c.uid}
              type="button"
              onClick={() => insertMention(c)}
              className="w-full px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between text-xs cursor-pointer"
            >
              <span className="font-semibold text-slate-800 dark:text-slate-100">{c.displayName}</span>
              <span className="text-[11px] text-slate-400">{c.role}</span>
            </button>
          ))}
        </div>
      )}

      {/* Emoji Picker Popover */}
      {emojiOpen && (
        <div className="absolute bottom-full left-3 mb-2 w-72 sm:w-80 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-3 z-30 space-y-2.5">
          {Object.entries(EMOJI_GROUPS).map(([groupName, emojis]) => (
            <div key={groupName}>
              <p className="text-[10px] font-semibold uppercase text-slate-400 mb-1">{groupName}</p>
              <div className="grid grid-cols-6 gap-1">
                {emojis.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => {
                      setText((prev) => prev + em);
                      textareaRef.current?.focus();
                    }}
                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-lg cursor-pointer"
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Attachment Type Menu */}
      {attachMenuOpen && (
        <div className="absolute bottom-full left-12 mb-2 w-56 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl py-1.5 text-xs z-30">
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            className="w-full px-3.5 py-2.5 text-left flex items-center gap-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Camera className="w-4 h-4 text-emerald-500" /> Imágenes y fotos
          </button>
          <button
            type="button"
            onClick={() => videoInputRef.current?.click()}
            className="w-full px-3.5 py-2.5 text-left flex items-center gap-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Film className="w-4 h-4 text-sky-500" /> Videos cortos (MP4/WebM)
          </button>
          <button
            type="button"
            onClick={() => docInputRef.current?.click()}
            className="w-full px-3.5 py-2.5 text-left flex items-center gap-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-amber-500" /> Documentos (PDF, Word, Excel)
          </button>
        </div>
      )}

      {/* Hidden File Inputs */}
      <input
        ref={imageInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleFilesSelected}
        className="hidden"
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/mp4,video/webm"
        onChange={handleFilesSelected}
        className="hidden"
      />
      <input
        ref={docInputRef}
        type="file"
        multiple
        accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.csv"
        onChange={handleFilesSelected}
        className="hidden"
      />

      {/* Main Input Bar */}
      {recording ? (
        <div className="px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
            <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
              Grabando nota de voz · {Math.floor(recordSec / 60)}:{String(recordSec % 60).padStart(2, '0')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => stopVoiceRecording(false)}
              className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Descartar
            </button>
            <button
              type="button"
              onClick={() => stopVoiceRecording(true)}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-white" /> Listo
            </button>
          </div>
        </div>
      ) : (
        <div className="px-3 py-2.5 flex items-end gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              setAttachMenuOpen(false);
              setEmojiOpen((v) => !v);
            }}
            title="Selector de emojis"
            className="p-2.5 rounded-xl hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0 cursor-pointer"
          >
            <Smile className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setEmojiOpen(false);
              setAttachMenuOpen((v) => !v);
            }}
            title="Adjuntar imagen, documento o archivo"
            className="p-2.5 rounded-xl hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0 cursor-pointer"
          >
            <Paperclip className="w-5 h-5" />
          </button>

          <textarea
            ref={textareaRef}
            rows={1}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              notifyTyping(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSubmit();
              }
            }}
            placeholder="Escribe un mensaje... (Enter envía · Shift+Enter nueva línea)"
            className="flex-1 max-h-36 px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 resize-none focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />

          {text.trim().length > 0 || pendingFiles.length > 0 || editingMsg ? (
            <button
              type="button"
              disabled={Boolean(uploadProgress)}
              onClick={() => void handleSubmit()}
              title={editingMsg ? 'Guardar edición' : 'Enviar mensaje'}
              className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shrink-0 shadow cursor-pointer disabled:opacity-50"
            >
              <Send className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void startVoiceRecording()}
              title="Grabar audio desde el micrófono"
              className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shrink-0 shadow cursor-pointer"
            >
              <Mic className="w-5 h-5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
