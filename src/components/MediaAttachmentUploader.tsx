import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Film,
  Image as ImageIcon,
  Link2,
  Maximize2,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import {
  MediaAttachment,
  MediaKind,
  fileToMediaAttachment,
  getEntityMedia,
  resolveMediaAttachmentUrl,
  urlToMediaAttachment,
} from '../lib/mediaUtils';

interface MediaAttachmentUploaderProps {
  attachments: MediaAttachment[];
  onChange: (next: MediaAttachment[]) => void;
  label?: string;
  compact?: boolean;
  maxItems?: number;
  isDark?: boolean;
}

export const MediaAttachmentUploader: React.FC<MediaAttachmentUploaderProps> = ({
  attachments,
  onChange,
  label = 'Adjuntar Foto, Video o GIF',
  compact = false,
  maxItems = 8,
  isDark = true,
}) => {
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const gifInputRef = useRef<HTMLInputElement | null>(null);

  const [showUrlBar, setShowUrlBar] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [urlKind, setUrlKind] = useState<MediaKind>('image');
  const [previewItem, setPreviewItem] = useState<MediaAttachment | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    void Promise.all(attachments.map(async (item) => [item.id, await resolveMediaAttachmentUrl(item)] as const))
      .then((entries) => { if (active) setResolvedUrls(Object.fromEntries(entries)); })
      .catch(() => { if (active) setResolvedUrls({}); });
    return () => { active = false; };
  }, [attachments]);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setLoading(true);
    setUploadError('');
    try {
      const remaining = Math.max(0, maxItems - attachments.length);
      const selected = Array.from(files).slice(0, remaining);
      const converted = await Promise.all(selected.map((f) => fileToMediaAttachment(f)));
      onChange([...attachments, ...converted]);
      if (converted.some((item) => item.syncStatus === 'local-only')) {
        const failed = converted.find((item) => item.syncStatus === 'local-only');
        setUploadError(`Guardado en este dispositivo; pendiente de nube. ${failed?.syncError || ''}`);
      }
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'No se pudo guardar el archivo.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddUrl = () => {
    if (!urlInput.trim()) return;
    const item = urlToMediaAttachment(urlInput, urlKind);
    if (!item) return;
    onChange([...attachments.slice(0, maxItems - 1), item]);
    setUrlInput('');
    setShowUrlBar(false);
  };

  const handleRemove = (id: string) => {
    onChange(attachments.filter((a) => a.id !== id));
  };

  const borderCls = isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-50';
  const btnCls = isDark
    ? 'border-white/[0.1] bg-[#121722] text-slate-200 hover:border-white/25'
    : 'border-slate-200/80 bg-white text-slate-700 hover:border-slate-300';

  return (
    <div className={`rounded-xl border p-3 space-y-2.5 text-xs ${borderCls}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
          {label} <span className="font-normal text-[var(--sp-text-muted)] tabular-nums">({attachments.length}/{maxItems})</span>
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={imageInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              void handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
          />
          <input
            ref={videoInputRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime,video/*"
            multiple
            className="hidden"
            onChange={(e) => {
              void handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
          />
          <input
            ref={gifInputRef}
            type="file"
            accept="image/gif,.gif"
            multiple
            className="hidden"
            onChange={(e) => {
              void handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            disabled={loading || attachments.length >= maxItems}
            onClick={() => imageInputRef.current?.click()}
            className={`px-2.5 py-1.5 rounded-lg border font-medium flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${btnCls}`}
          >
            <ImageIcon className="w-3.5 h-3.5 text-emerald-500" />
            <span>{compact ? 'Foto' : 'Importar Foto'}</span>
          </button>

          <button
            type="button"
            disabled={loading || attachments.length >= maxItems}
            onClick={() => videoInputRef.current?.click()}
            className={`px-2.5 py-1.5 rounded-lg border font-medium flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${btnCls}`}
          >
            <Film className="w-3.5 h-3.5 text-sky-500" />
            <span>{compact ? 'Video' : 'Importar Video'}</span>
          </button>

          <button
            type="button"
            disabled={loading || attachments.length >= maxItems}
            onClick={() => gifInputRef.current?.click()}
            className={`px-2.5 py-1.5 rounded-lg border font-medium flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${btnCls}`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>{compact ? 'GIF' : 'Importar GIF'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowUrlBar((v) => !v)}
            className={`px-2.5 py-1.5 rounded-lg border font-medium flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${btnCls}`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>URL</span>
          </button>
        </div>
      </div>

      {showUrlBar && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <select
            value={urlKind}
            onChange={(e) => setUrlKind(e.target.value as MediaKind)}
            className={`px-2.5 py-1.5 rounded-lg border ${btnCls}`}
          >
            <option value="image">Foto</option>
            <option value="gif">GIF</option>
            <option value="video">Video</option>
          </select>
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://... (enlace directo a foto, GIF o video)"
            className={`flex-1 min-w-[180px] px-2.5 py-1.5 rounded-lg border ${btnCls}`}
          />
          <button
            type="button"
            onClick={handleAddUrl}
            className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold cursor-pointer whitespace-nowrap"
          >
            Adjuntar
          </button>
        </div>
      )}

      {uploadError && <p role="status" className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-[11px] text-amber-600">{uploadError}</p>}

      {attachments.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          {attachments.map((item) => (
            <div
              key={item.id}
              className={`relative rounded-lg border overflow-hidden group ${btnCls}`}
            >
              <button
                type="button"
                onClick={() => setPreviewItem(item)}
                className="w-full text-left cursor-pointer block"
              >
                {item.kind === 'video' ? (
                  <div className="h-20 bg-slate-950 flex items-center justify-center relative">
                    {(item.dataUrl || resolvedUrls[item.id]) ? (
                      <video
                        src={item.dataUrl || resolvedUrls[item.id]}
                        muted
                        className="w-full h-full object-cover opacity-80"
                      />
                    ) : null}
                    <Play className="w-5 h-5 text-white absolute" />
                  </div>
                ) : (
                  <img
                    src={item.dataUrl || resolvedUrls[item.id]}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-20 object-cover"
                  />
                )}
                <div className="px-2 py-1 text-[10px] truncate">
                  <span className="font-mono uppercase mr-1 text-rose-500">
                    {item.kind === 'gif' ? 'GIF' : item.kind === 'video' ? 'VID' : 'IMG'}
                  </span>
                  <span>{item.name}</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleRemove(item.id)}
                title="Quitar archivo"
                className="absolute top-1 right-1 p-1 rounded-md bg-slate-950/75 text-white hover:bg-red-600 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {previewItem && (
        <MediaLightboxModal item={previewItem} onClose={() => setPreviewItem(null)} />
      )}
    </div>
  );
};

export const MediaAttachmentGallery: React.FC<{
  attachments?: MediaAttachment[];
  entityId?: string;
  compact?: boolean;
}> = ({ attachments, entityId, compact = false }) => {
  const [registryItems, setRegistryItems] = useState<MediaAttachment[]>(() =>
    entityId ? getEntityMedia(entityId) : []
  );
  const [previewItem, setPreviewItem] = useState<MediaAttachment | null>(null);
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!entityId) return;
    setRegistryItems(getEntityMedia(entityId));
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent<{ entityId?: string }>).detail;
      if (!detail?.entityId || detail.entityId === entityId) {
        setRegistryItems(getEntityMedia(entityId));
      }
    };
    window.addEventListener('sportpro-media-updated', handler);
    return () => window.removeEventListener('sportpro-media-updated', handler);
  }, [entityId]);

  const items = attachments && attachments.length > 0 ? attachments : registryItems;
  useEffect(() => {
    let active = true;
    void Promise.all(items.map(async (item) => [item.id, await resolveMediaAttachmentUrl(item)] as const))
      .then((entries) => { if (active) setResolvedUrls(Object.fromEntries(entries)); })
      .catch(() => { if (active) setResolvedUrls({}); });
    return () => { active = false; };
  }, [items]);
  if (!items || items.length === 0) return null;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setPreviewItem(item)}
            className="relative rounded-lg border border-slate-300 dark:border-white/15 overflow-hidden group cursor-pointer bg-slate-950/20"
            title={`${item.name} (${item.sizeLabel})`}
          >
            {item.kind === 'video' ? (
              <div
                className={`${compact ? 'w-14 h-10' : 'w-20 h-14'} bg-slate-900 flex items-center justify-center relative`}
              >
                {(item.dataUrl || resolvedUrls[item.id]) ? (
                  <video src={item.dataUrl || resolvedUrls[item.id]} muted className="w-full h-full object-cover opacity-80" />
                ) : null}
                <Play className="w-4 h-4 text-white absolute" />
              </div>
            ) : (
              <img
                src={item.dataUrl || resolvedUrls[item.id]}
                alt={item.name}
                referrerPolicy="no-referrer"
                className={`${compact ? 'w-14 h-10' : 'w-20 h-14'} object-cover`}
              />
            )}
            <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-slate-950/75 text-[9px] font-mono text-white">
              {item.kind === 'gif' ? 'GIF' : item.kind === 'video' ? 'VIDEO' : 'FOTO'}
            </span>
            <Maximize2 className="w-3 h-3 text-white absolute top-0.5 right-0.5 opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        ))}
      </div>

      {previewItem && (
        <MediaLightboxModal item={previewItem} onClose={() => setPreviewItem(null)} />
      )}
    </>
  );
};

export const MediaLightboxModal: React.FC<{
  item: MediaAttachment;
  onClose: () => void;
}> = ({ item, onClose }) => {
  const [resolvedUrl, setResolvedUrl] = useState(item.dataUrl);
  useEffect(() => {
    let active = true;
    void resolveMediaAttachmentUrl(item).then((url) => { if (active) setResolvedUrl(url); }).catch(() => undefined);
    return () => { active = false; };
  }, [item]);
  const modal = (
    <div
      className="fixed inset-0 z-[200] bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-2xl bg-[#121722] border border-white/[0.1] overflow-hidden text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-3 text-xs">
          <div className="min-w-0">
            <p className="font-semibold truncate">{item.name}</p>
            <p className="text-slate-400 font-mono text-[11px]">
              {item.kind.toUpperCase()} · {item.sizeLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 flex items-center justify-center bg-black/50 max-h-[75vh]">
          {item.kind === 'video' ? (
            resolvedUrl ? (
              <video
                src={resolvedUrl}
                controls
                autoPlay
                className="max-h-[65vh] max-w-full rounded-lg"
              />
            ) : (
              <p className="text-xs text-slate-400 py-10">
                Video local de sesión anterior ({item.name}). Volvé a adjuntarlo si necesitás reproducirlo.
              </p>
            )
          ) : (
            <img
              src={resolvedUrl}
              alt={item.name}
              referrerPolicy="no-referrer"
              className="max-h-[65vh] max-w-full object-contain rounded-lg"
            />
          )}
        </div>
      </div>
    </div>
  );
  if (typeof document === 'undefined') return modal;
  return createPortal(modal, document.body);
};
