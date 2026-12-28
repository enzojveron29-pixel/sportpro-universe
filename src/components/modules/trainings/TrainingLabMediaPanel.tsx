import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ExternalLink,
  FileText,
  Film,
  Image as ImageIcon,
  Layers,
  Paperclip,
  RefreshCw,
  RotateCcw,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  PlanningMediaAsset,
  cancelMediaUpload,
  formatBytes,
  resolveMediaPreviewUrl,
  uploadPlanningMediaAsset,
} from '../../../lib/planningMedia';
import { DailyWorkoutLab, WorkoutMediaLink } from '../../../lib/trainingLabUtils';
import { ExerciseMediaLightboxModal } from '../exercises/ExerciseMediaLightboxModal';
import { ExerciseMediaItem } from '../exercises/exerciseMediaHelper';

interface TrainingLabMediaPanelProps {
  isDark: boolean;
  canEdit: boolean;
  institutionId: string;
  uploadedByName: string;
  workout: DailyWorkoutLab;
  allMediaAssets: PlanningMediaAsset[];
  onRegisterNewMediaAsset: (asset: PlanningMediaAsset) => void;
  onReplaceMediaAsset: (oldAssetId: string, newAsset: PlanningMediaAsset) => void;
  onUpdateWorkoutMedia: (
    nextAssetIds: string[],
    nextLinks: WorkoutMediaLink[]
  ) => void;
  onUpdateAssetMetadata: (assetId: string, patch: Partial<PlanningMediaAsset>) => void;
}

interface PendingUploadItem {
  localId: string;
  file: File;
  progress: number;
  status: 'uploading' | 'error' | 'cancelled' | 'done';
  errorMessage?: string;
}

export const TrainingLabMediaPanel: React.FC<TrainingLabMediaPanelProps> = ({
  isDark,
  canEdit,
  institutionId,
  uploadedByName,
  workout,
  allMediaAssets,
  onRegisterNewMediaAsset,
  onReplaceMediaAsset,
  onUpdateWorkoutMedia,
  onUpdateAssetMetadata,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const [replacingAssetId, setReplacingAssetId] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [pendingUploads, setPendingUploads] = useState<PendingUploadItem[]>([]);
  const [targetScope, setTargetScope] = useState<WorkoutMediaLink['targetScope']>('workout');
  const [targetId, setTargetId] = useState<string>(workout.id);
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});
  const [lightboxAsset, setLightboxAsset] = useState<PlanningMediaAsset | null>(null);
  const [showReuseLibrary, setShowReuseLibrary] = useState(false);

  const attachedAssets = useMemo(() => {
    const idSet = new Set([
      ...workout.mediaAssetIds,
      ...workout.mediaLinks.map((l) => l.assetId),
    ]);
    return allMediaAssets.filter((m) => idSet.has(m.id));
  }, [allMediaAssets, workout.mediaAssetIds, workout.mediaLinks]);

  const reusableAssets = useMemo(() => {
    const attachedSet = new Set(attachedAssets.map((a) => a.id));
    return allMediaAssets.filter((m) => !attachedSet.has(m.id));
  }, [allMediaAssets, attachedAssets]);

  useEffect(() => {
    let cancelled = false;
    const resolveAll = async () => {
      const next: Record<string, string> = {};
      for (const item of [...attachedAssets, ...reusableAssets.slice(0, 12)]) {
        try {
          next[item.id] = await resolveMediaPreviewUrl(item);
        } catch {
          next[item.id] = item.downloadUrl;
        }
      }
      if (!cancelled) setResolvedUrls(next);
    };
    resolveAll();
    return () => {
      cancelled = true;
    };
  }, [attachedAssets, reusableAssets]);

  const targetOptions = useMemo(() => {
    if (targetScope === 'block') {
      return workout.blocks.map((b) => ({ id: b.id, label: b.name }));
    }
    if (targetScope === 'exercise' || targetScope === 'instructions' || targetScope === 'notes') {
      return workout.exercises.map((e) => ({ id: e.id, label: e.exerciseName }));
    }
    return [{ id: workout.id, label: workout.title || 'Entrenamiento completo' }];
  }, [targetScope, workout]);

  useEffect(() => {
    if (targetOptions.length > 0 && !targetOptions.some((o) => o.id === targetId)) {
      setTargetId(targetOptions[0].id);
    }
  }, [targetOptions, targetId]);

  const processFiles = async (files: FileList | File[]) => {
    if (!canEdit) return;
    const arr = Array.from(files);
    for (const file of arr) {
      const localId = `upl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setPendingUploads((prev) => [
        ...prev,
        { localId, file, progress: 5, status: 'uploading' },
      ]);
      try {
        const asset = await uploadPlanningMediaAsset({
          localId,
          file,
          institutionId,
          title: file.name.replace(/\.[^.]+$/, ''),
          description: `Recurso de ${workout.title || workout.code}`,
          folderId: 'folder_exercises',
          sport: workout.sport,
          category: workout.categoryName,
          tags: [workout.code, workout.sport, 'Training Lab'],
          relatedSessionIds: [workout.id],
          uploadedByName,
          onProgress: (pct) => {
            setPendingUploads((prev) =>
              prev.map((u) => (u.localId === localId ? { ...u, progress: pct } : u))
            );
          },
        });
        onRegisterNewMediaAsset(asset);
        const link: WorkoutMediaLink = {
          id: `ml_${Date.now()}_${asset.id}`,
          assetId: asset.id,
          targetScope,
          targetId: targetId || workout.id,
          title: asset.title,
          mediaType: asset.mediaType,
        };
        onUpdateWorkoutMedia(
          Array.from(new Set([...workout.mediaAssetIds, asset.id])),
          [...workout.mediaLinks, link]
        );
        setPendingUploads((prev) =>
          prev.map((u) => (u.localId === localId ? { ...u, progress: 100, status: 'done' } : u))
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Error al subir archivo.';
        setPendingUploads((prev) =>
          prev.map((u) =>
            u.localId === localId ? { ...u, status: 'error', errorMessage: msg } : u
          )
        );
      }
    }
  };

  const handleRetryUpload = (item: PendingUploadItem) => {
    setPendingUploads((prev) => prev.filter((u) => u.localId !== item.localId));
    processFiles([item.file]);
  };

  const handleReplaceFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !replacingAssetId || !canEdit) return;
    const localId = `rep_${Date.now()}`;
    try {
      const newAsset = await uploadPlanningMediaAsset({
        localId,
        file,
        institutionId,
        title: file.name.replace(/\.[^.]+$/, ''),
        description: 'Reemplazo multimedia directo en Training Lab',
        folderId: 'folder_exercises',
        sport: workout.sport,
        category: workout.categoryName,
        tags: [workout.code, 'Reemplazo'],
        relatedSessionIds: [workout.id],
        uploadedByName,
        onProgress: () => undefined,
      });
      onReplaceMediaAsset(replacingAssetId, newAsset);
      const nextAssetIds = workout.mediaAssetIds.map((id) =>
        id === replacingAssetId ? newAsset.id : id
      );
      const nextLinks = workout.mediaLinks.map((l) =>
        l.assetId === replacingAssetId
          ? { ...l, assetId: newAsset.id, title: newAsset.title, mediaType: newAsset.mediaType }
          : l
      );
      onUpdateWorkoutMedia(nextAssetIds, nextLinks);
    } finally {
      setReplacingAssetId(null);
      if (replaceInputRef.current) replaceInputRef.current.value = '';
    }
  };

  const handleAttachExistingAsset = (asset: PlanningMediaAsset) => {
    const link: WorkoutMediaLink = {
      id: `ml_${Date.now()}_${asset.id}`,
      assetId: asset.id,
      targetScope,
      targetId: targetId || workout.id,
      title: asset.title,
      mediaType: asset.mediaType,
    };
    onUpdateWorkoutMedia(
      Array.from(new Set([...workout.mediaAssetIds, asset.id])),
      [...workout.mediaLinks, link]
    );
  };

  const handleDetachAsset = (assetId: string) => {
    onUpdateWorkoutMedia(
      workout.mediaAssetIds.filter((id) => id !== assetId),
      workout.mediaLinks.filter((l) => l.assetId !== assetId)
    );
  };

  const cardBg = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';
  const subCardBg = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100'
    : 'bg-slate-50/90 border-slate-200/90 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark
    ? 'rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-1.5 text-xs text-slate-100 focus:border-rose-500 focus:outline-none'
    : 'rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-rose-500 focus:outline-none';

  return (
    <div className="space-y-5">
      {/* Upload & Target Assignment Bar */}
      <div
        className={`p-5 ${cardBg}`}
        style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-rose-500">
              <Film className="h-4 w-4" />
              Centro Multimedia Integrado del Entrenamiento
            </h3>
            <p className={`text-xs ${mutedCls}`}>
              JPG, PNG, WEBP, GIF animados, MP4, MOV, WEBM y PDF · Vincula archivos a la sesión, bloque, ejercicio o notas
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={targetScope}
              onChange={(e) => setTargetScope(e.target.value as WorkoutMediaLink['targetScope'])}
              className={inputCls}
            >
              <option value="workout">Destino: Sesión general</option>
              <option value="block">Destino: Bloque específico</option>
              <option value="exercise">Destino: Ejercicio</option>
              <option value="instructions">Destino: Instrucciones</option>
              <option value="notes">Destino: Notas</option>
            </select>
            <select
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              className={inputCls}
            >
              {targetOptions.map((o) => (
                <option key={o.id} value={o.id}>{o.label}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowReuseLibrary((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                showReuseLibrary
                  ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                  : isDark
                  ? 'border-white/[0.10] hover:bg-white/[0.06]'
                  : 'border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Reutilizar Centro Multimedia ({reusableAssets.length})
            </button>
          </div>
        </div>

        {/* Drag and Drop Zone */}
        {canEdit && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              if (e.dataTransfer.files?.length) processFiles(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition ${
              dragActive
                ? 'border-rose-500 bg-rose-500/10'
                : isDark
                ? 'border-white/[0.10] bg-[#0B0E14] hover:border-white/[0.20]'
                : 'border-slate-300 bg-slate-50 hover:border-slate-400'
            }`}
          >
            <UploadCloud className="mx-auto h-8 w-8 text-rose-500" />
            <p className="mt-2 text-sm font-bold">
              Arrastra archivos aquí o haz clic para seleccionar múltiples desde tu computadora
            </p>
            <p className={`mt-1 text-xs ${mutedCls}`}>
              Soporta GIF animados nativos, reproductor MP4/WEBM integrado y documentos PDF de táctica/protocolos
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.webp,.gif,.mp4,.mov,.webm,.pdf"
              onChange={(e) => {
                if (e.target.files?.length) processFiles(e.target.files);
              }}
              className="hidden"
            />
            <input
              ref={replaceInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.gif,.mp4,.mov,.webm,.pdf"
              onChange={handleReplaceFile}
              className="hidden"
            />
          </div>
        )}

        {/* Active Uploads Progress */}
        {pendingUploads.length > 0 && (
          <div className="mt-4 space-y-2">
            {pendingUploads.map((u) => (
              <div key={u.localId} className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 ${subCardBg}`}>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="truncate">{u.file.name} ({formatBytes(u.file.size)})</span>
                    <span className="font-mono tabular-nums text-rose-500">
                      {u.status === 'done' ? 'Completado' : u.status === 'error' ? 'Error' : `${u.progress}%`}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      className={`h-full transition-all ${
                        u.status === 'error' ? 'bg-rose-500' : u.status === 'done' ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                      style={{ width: `${u.progress}%` }}
                    />
                  </div>
                  {u.errorMessage && <p className="mt-1 text-[11px] text-rose-400">{u.errorMessage}</p>}
                </div>
                <div className="flex items-center gap-1.5">
                  {u.status === 'uploading' && (
                    <button
                      type="button"
                      onClick={() => {
                        cancelMediaUpload(u.localId);
                        setPendingUploads((prev) =>
                          prev.map((x) => (x.localId === u.localId ? { ...x, status: 'cancelled' } : x))
                        );
                      }}
                      className="rounded-lg border border-white/[0.10] px-2.5 py-1 text-[11px] font-semibold text-amber-400"
                    >
                      Cancelar
                    </button>
                  )}
                  {(u.status === 'error' || u.status === 'cancelled') && (
                    <button
                      type="button"
                      onClick={() => handleRetryUpload(u)}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-rose-500"
                    >
                      <RotateCcw className="h-3 w-3" /> Reintentar
                    </button>
                  )}
                  {u.status === 'done' && (
                    <button
                      type="button"
                      onClick={() => setPendingUploads((prev) => prev.filter((x) => x.localId !== u.localId))}
                      className="text-slate-400"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Reuse Picker Drawer from Centro Multimedia */}
        {showReuseLibrary && (
          <div className={`mt-4 rounded-xl border p-4 ${subCardBg}`}>
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-sky-400">
                Archivos existentes en Centro Multimedia (sin duplicar almacenamiento)
              </p>
              <button type="button" onClick={() => setShowReuseLibrary(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            {reusableAssets.length === 0 ? (
              <p className={`text-xs ${mutedCls}`}>Todos los archivos institucionales disponibles ya están vinculados o aún no hay archivos cargados.</p>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                {reusableAssets.slice(0, 12).map((m) => (
                  <div key={m.id} className={`flex flex-col justify-between rounded-xl border p-2.5 ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200/90 bg-white'}`}>
                    <div>
                      <p className="font-mono text-[10px] uppercase text-rose-500">{m.mediaType}</p>
                      <p className="truncate text-xs font-bold">{m.title}</p>
                      <p className={`truncate text-[10px] ${mutedCls}`}>{m.sport}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAttachExistingAsset(m)}
                      className="mt-2 inline-flex items-center justify-center gap-1 rounded-lg bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-500 transition hover:bg-rose-600 hover:text-white"
                    >
                      <Paperclip className="h-3 w-3" /> Vincular
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Visual Gallery of Attached Media */}
      <div
        className={`p-5 ${cardBg}`}
        style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
      >
        <h4 className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
          <ImageIcon className="h-4 w-4 text-sky-400" />
          Galería Multimedia del Entrenamiento ({attachedAssets.length})
        </h4>
        {attachedAssets.length === 0 ? (
          <p className={`py-8 text-center text-xs ${mutedCls}`}>
            Sube imágenes, videos, GIFs técnicos o PDFs arriba para visualizarlos aquí y en el Modo Vivo.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {attachedAssets.map((asset) => {
              const previewUrl = resolvedUrls[asset.id] || asset.downloadUrl;
              const links = workout.mediaLinks.filter((l) => l.assetId === asset.id);
              return (
                <div key={asset.id} className={`flex flex-col justify-between overflow-hidden rounded-2xl border p-3.5 ${subCardBg}`}>
                  <div>
                    <div
                      onClick={() => setLightboxAsset(asset)}
                      className="mb-3 cursor-pointer overflow-hidden rounded-xl bg-black/40"
                    >
                      {asset.mediaType === 'video' ? (
                        <video src={previewUrl} controls className="h-44 w-full object-contain" />
                      ) : asset.mediaType === 'pdf' ? (
                        <div className="flex h-44 flex-col items-center justify-center gap-2 p-4 text-center">
                          <FileText className="h-10 w-10 text-emerald-400" />
                          <span className="text-xs font-bold">Documento PDF</span>
                          <a
                            href={previewUrl}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:underline"
                          >
                            Abrir PDF <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      ) : (
                        <img
                          src={previewUrl}
                          alt={asset.title}
                          className="h-44 w-full object-cover transition hover:scale-105"
                        />
                      )}
                    </div>

                    <span className="font-mono text-[10px] font-bold uppercase text-rose-500">
                      {asset.mediaType.toUpperCase()} · {formatBytes(asset.sizeBytes)}
                    </span>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={asset.title}
                      onChange={(e) => onUpdateAssetMetadata(asset.id, { title: e.target.value })}
                      className={`mt-1 w-full bg-transparent text-sm font-bold focus:outline-none`}
                    />
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={asset.description}
                      onChange={(e) => onUpdateAssetMetadata(asset.id, { description: e.target.value })}
                      placeholder="Descripción técnica..."
                      className={`mt-0.5 w-full bg-transparent text-xs focus:outline-none ${mutedCls}`}
                    />
                    {links.length > 0 && (
                      <p className="mt-1.5 text-[11px] text-sky-400">
                        Destino: {links.map((l) => l.targetScope).join(', ')}
                      </p>
                    )}
                  </div>

                  {canEdit && (
                    <div className={`mt-3 flex items-center justify-between gap-2 border-t pt-2.5 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
                      <button
                        type="button"
                        onClick={() => {
                          setReplacingAssetId(asset.id);
                          replaceInputRef.current?.click();
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-400 hover:underline"
                      >
                        <RefreshCw className="h-3 w-3" /> Reemplazar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDetachAsset(asset.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-400 hover:underline"
                      >
                        <Trash2 className="h-3 w-3" /> Quitar
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Unified Pro Fullscreen Media Lightbox */}
      {lightboxAsset && (() => {
        const galleryItems: ExerciseMediaItem[] = attachedAssets
          .map((a): ExerciseMediaItem => ({
            id: a.id,
            kind: a.mediaType,
            url: resolvedUrls[a.id] || a.downloadUrl,
            title: a.title || a.fileName,
            subtitle: a.description || formatBytes(a.sizeBytes),
          }))
          .filter((it) => Boolean(it.url));
        const activeIdx = Math.max(
          0,
          galleryItems.findIndex((it) => it.id === lightboxAsset.id)
        );
        return (
          <ExerciseMediaLightboxModal
            isOpen={Boolean(lightboxAsset)}
            title={lightboxAsset.title || lightboxAsset.fileName}
            subtitle={lightboxAsset.description || workout.title}
            items={
              galleryItems.length > 0
                ? galleryItems
                : [
                    {
                      id: lightboxAsset.id,
                      kind: lightboxAsset.mediaType,
                      url: resolvedUrls[lightboxAsset.id] || lightboxAsset.downloadUrl,
                      title: lightboxAsset.title,
                    },
                  ]
            }
            initialIndex={activeIdx}
            onClose={() => setLightboxAsset(null)}
          />
        );
      })()}
    </div>
  );
};
