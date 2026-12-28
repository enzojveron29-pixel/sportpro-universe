import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  FileText,
  Film,
  FolderPlus,
  HardDrive,
  Image as ImageIcon,
  Play,
  RefreshCw,
  Search,
  Star,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  ALLOWED_MEDIA_EXTENSIONS,
  DEFAULT_MAX_MEDIA_MB,
  HARD_LIMIT_MEDIA_MB,
  MediaFolder,
  PlanningMediaAsset,
  PlanningMediaType,
  UploadTaskProgress,
  cancelMediaUpload,
  formatBytes,
  resolveMediaPreviewUrl,
  uploadPlanningMediaAsset,
  validateMediaFile,
} from '../../../lib/planningMedia';
import { SPORTS_DISCIPLINES_CATALOG } from '../../../lib/planningUtils';
import { ExerciseMediaLightboxModal } from '../exercises/ExerciseMediaLightboxModal';
import { ExerciseMediaItem } from '../exercises/exerciseMediaHelper';
import { CrimsonSectionBanner } from '../shared/NeonArenaCard';

interface MediaCenterTabProps {
  isDark: boolean;
  institutionId: string;
  userName: string;
  canUpload: boolean;
  canDelete: boolean;
  assets: PlanningMediaAsset[];
  folders: MediaFolder[];
  onAddAsset: (asset: PlanningMediaAsset) => void;
  onUpdateAssetMeta: (
    assetId: string,
    patch: Partial<
      Pick<
        PlanningMediaAsset,
        'description' | 'folderId' | 'sport' | 'category' | 'tags' | 'isFavorite'
      >
    >
  ) => void;
  onDeleteAsset: (asset: PlanningMediaAsset) => void;
  onCreateFolder: (name: string) => void;
}

interface PendingDraftFile {
  localId: string;
  file: File;
  mediaType: PlanningMediaType;
  previewObjectUrl: string;
  title: string;
  description: string;
  tagsRaw: string;
  folderId: string;
  sport: string;
}

export const MediaCenterTab: React.FC<MediaCenterTabProps> = ({
  isDark,
  institutionId,
  userName,
  canUpload,
  canDelete,
  assets,
  folders,
  onAddAsset,
  onUpdateAssetMeta,
  onDeleteAsset,
  onCreateFolder,
}) => {
  const [maxSizeMB, setMaxSizeMB] = useState<number>(DEFAULT_MAX_MEDIA_MB);
  const [selectedFolder, setSelectedFolder] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | PlanningMediaType>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const [pendingDrafts, setPendingDrafts] = useState<PendingDraftFile[]>([]);
  const [uploadQueue, setUploadQueue] = useState<UploadTaskProgress[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [viewerAsset, setViewerAsset] = useState<PlanningMediaAsset | null>(null);
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    const loadUrls = async () => {
      const next: Record<string, string> = {};
      for (const a of assets.slice(0, 60)) {
        next[a.id] = await resolveMediaPreviewUrl(a);
      }
      if (active) setResolvedUrls(next);
    };
    void loadUrls();
    return () => {
      active = false;
    };
  }, [assets]);

  const cardCls = isDark
    ? 'sp-neon-card bg-[#0B0F18] text-slate-100'
    : 'sp-neon-card bg-white text-slate-900';
  const inputCls = isDark
    ? 'rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-rose-500 focus:outline-none'
    : 'rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-rose-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  const totalBytesUsed = useMemo(
    () => assets.reduce((sum, a) => sum + (a.sizeBytes || 0), 0),
    [assets]
  );

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => {
      if (selectedFolder !== 'all' && a.folderId !== selectedFolder) return false;
      if (typeFilter !== 'all' && a.mediaType !== typeFilter) return false;
      if (favoritesOnly && !a.isFavorite) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.fileName.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q)) ||
        a.sport.toLowerCase().includes(q)
      );
    });
  }, [assets, selectedFolder, typeFilter, favoritesOnly, search]);

  const queueIncomingFiles = (fileList: FileList | null) => {
    if (!fileList || !canUpload) return;
    setValidationError(null);
    const accepted: PendingDraftFile[] = [];
    const errors: string[] = [];

    Array.from(fileList).forEach((file) => {
      const res = validateMediaFile(file, maxSizeMB);
      if (res.valid === false) {
        errors.push(res.reason);
      } else {
        accepted.push({
          localId: `up_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          file,
          mediaType: res.mediaType,
          previewObjectUrl: URL.createObjectURL(file),
          title: file.name.replace(/\.[^.]+$/, ''),
          description: '',
          tagsRaw: '',
          folderId: selectedFolder !== 'all' ? selectedFolder : folders[0]?.id || 'folder_general',
          sport: 'Multi-deporte',
        });
      }
    });

    if (errors.length > 0) setValidationError(errors.join(' '));
    if (accepted.length > 0) {
      setPendingDrafts((prev) => [...prev, ...accepted]);
    }
  };

  const runSingleUpload = async (draft: PendingDraftFile) => {
    setUploadQueue((prev) => [
      ...prev.filter((u) => u.localId !== draft.localId),
      {
        localId: draft.localId,
        fileName: draft.file.name,
        mediaType: draft.mediaType,
        sizeBytes: draft.file.size,
        progressPct: 5,
        status: 'uploading',
      },
    ]);

    try {
      const created = await uploadPlanningMediaAsset({
        localId: draft.localId,
        file: draft.file,
        institutionId,
        title: draft.title.trim() || draft.file.name,
        description: draft.description.trim(),
        folderId: draft.folderId,
        sport: draft.sport,
        category: 'Planificación',
        tags: draft.tagsRaw
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        uploadedByName: userName,
        maxFileSizeMB: maxSizeMB,
        onProgress: (pct) => {
          setUploadQueue((prev) =>
            prev.map((u) => (u.localId === draft.localId ? { ...u, progressPct: pct } : u))
          );
        },
      });
      onAddAsset(created);
      setUploadQueue((prev) =>
        prev.map((u) =>
          u.localId === draft.localId
            ? { ...u, progressPct: 100, status: 'completed', assetId: created.id }
            : u
        )
      );
      setPendingDrafts((prev) => prev.filter((d) => d.localId !== draft.localId));
      URL.revokeObjectURL(draft.previewObjectUrl);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al subir archivo.';
      const isCancelled = msg.toLowerCase().includes('cancel');
      setUploadQueue((prev) =>
        prev.map((u) =>
          u.localId === draft.localId
            ? { ...u, status: isCancelled ? 'cancelled' : 'error', errorMessage: msg }
            : u
        )
      );
    }
  };

  const handleUploadAll = () => {
    pendingDrafts.forEach((d) => {
      void runSingleUpload(d);
    });
  };

  const handleRemoveDraft = (localId: string) => {
    const found = pendingDrafts.find((d) => d.localId === localId);
    if (found) URL.revokeObjectURL(found.previewObjectUrl);
    setPendingDrafts((prev) => prev.filter((d) => d.localId !== localId));
  };

  return (
    <div className="space-y-5">
      {/* Header & Storage Bar */}
      <div className={`rounded-2xl border p-5 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold">
              Centro Multimedia Deportivo (Firebase Storage + Galería Unificada)
            </h2>
            <p className={`text-xs ${mutedCls}`}>
              Importa imágenes (JPG, PNG, WEBP), videos (MP4, MOV, WEBM), GIFs animados y documentos PDF para reutilizar en ejercicios, bloques y sesiones sin duplicar cargas.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-50'}`}>
              <HardDrive className="h-4 w-4 text-rose-500" />
              <span className="font-mono font-bold tabular-nums">
                {assets.length} archivos · {formatBytes(totalBytesUsed)}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              <span className={mutedCls}>Límite máx (MB):</span>
              <input
                type="number"
                min={5}
                max={HARD_LIMIT_MEDIA_MB}
                value={maxSizeMB}
                onChange={(e) =>
                  setMaxSizeMB(Math.min(HARD_LIMIT_MEDIA_MB, Math.max(5, Number(e.target.value) || 50)))
                }
                className={`${inputCls} w-16 font-mono`}
              />
            </div>
          </div>
        </div>

        {/* Dropzone */}
        {canUpload ? (
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              queueIncomingFiles(e.dataTransfer.files);
            }}
            className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
              dragActive
                ? 'border-rose-500 bg-rose-500/10'
                : isDark
                ? 'border-white/[0.12] bg-[#0B0E14] hover:border-rose-500/60'
                : 'border-slate-300 bg-slate-50 hover:border-rose-500/60'
            }`}
          >
            <UploadCloud className="mb-2 h-8 w-8 text-rose-500" />
            <p className="text-sm font-bold">
              Arrastra archivos aquí o haz clic para seleccionar múltiples archivos
            </p>
            <p className={`mt-1 text-xs ${mutedCls}`}>
              Formatos: {ALLOWED_MEDIA_EXTENSIONS.map((x) => x.toUpperCase()).join(', ')} · Máximo configurable: {maxSizeMB} MB por archivo
            </p>
            <input
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.webp,.mp4,.mov,.webm,.gif,.pdf"
              onChange={(e) => {
                queueIncomingFiles(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
          </label>
        ) : (
          <div className={`mt-4 rounded-xl border p-3 text-xs ${mutedCls}`}>
            Tu rol actual tiene acceso de consulta al Centro Multimedia.
          </div>
        )}

        {validationError && (
          <div className="mt-3 flex items-center justify-between rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs text-rose-400">
            <span>{validationError}</span>
            <button type="button" onClick={() => setValidationError(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Pre-Upload Preview & Metadata Editor */}
        {pendingDrafts.length > 0 && (
          <div className={`mt-4 space-y-3 border-t pt-4 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-rose-500">
                Previsualización Previa a la Subida ({pendingDrafts.length})
              </h4>
              <button
                type="button"
                onClick={handleUploadAll}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
              >
                <UploadCloud className="h-4 w-4" />
                Iniciar Subida ({pendingDrafts.length})
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {pendingDrafts.map((d) => (
                <div
                  key={d.localId}
                  className={`flex gap-3 rounded-xl border p-3 ${
                    isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-50'
                  }`}
                >
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-black/40">
                    {(d.mediaType === 'image' || d.mediaType === 'gif') && (
                      <img src={d.previewObjectUrl} alt={d.title} className="h-full w-full object-cover" />
                    )}
                    {d.mediaType === 'video' && (
                      <video src={d.previewObjectUrl} className="h-full w-full object-cover" muted />
                    )}
                    {d.mediaType === 'pdf' && (
                      <div className="flex h-full items-center justify-center text-rose-400">
                        <FileText className="h-8 w-8" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        value={d.title}
                        onChange={(e) =>
                          setPendingDrafts((prev) =>
                            prev.map((x) =>
                              x.localId === d.localId ? { ...x, title: e.target.value } : x
                            )
                          )
                        }
                        placeholder="Título"
                        className={`${inputCls} w-full font-semibold`}
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveDraft(d.localId)}
                        className="text-rose-500"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={d.folderId}
                        onChange={(e) =>
                          setPendingDrafts((prev) =>
                            prev.map((x) =>
                              x.localId === d.localId ? { ...x, folderId: e.target.value } : x
                            )
                          )
                        }
                        className={inputCls}
                      >
                        {folders.map((f) => (
                          <option key={f.id} value={f.id}>{f.name}</option>
                        ))}
                      </select>
                      <select
                        value={d.sport}
                        onChange={(e) =>
                          setPendingDrafts((prev) =>
                            prev.map((x) =>
                              x.localId === d.localId ? { ...x, sport: e.target.value } : x
                            )
                          )
                        }
                        className={inputCls}
                      >
                        {SPORTS_DISCIPLINES_CATALOG.map((sp) => (
                          <option key={sp} value={sp}>{sp}</option>
                        ))}
                      </select>
                    </div>
                    <input
                      value={d.tagsRaw}
                      onChange={(e) =>
                        setPendingDrafts((prev) =>
                          prev.map((x) =>
                            x.localId === d.localId ? { ...x, tagsRaw: e.target.value } : x
                          )
                        )
                      }
                      placeholder="Etiquetas separadas por coma (ej. fuerza, sentadilla)"
                      className={`${inputCls} w-full`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Active / Recent Upload Progress Bars */}
        {uploadQueue.length > 0 && (
          <div className={`mt-4 space-y-2 border-t pt-3 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
            {uploadQueue.map((u) => (
              <div
                key={u.localId}
                className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-xs ${
                  isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/80 bg-slate-50'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="truncate font-semibold">{u.fileName}</span>
                    <span className="font-mono font-bold tabular-nums text-rose-500">{u.progressPct}%</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full transition-all ${
                        u.status === 'error'
                          ? 'bg-rose-500'
                          : u.status === 'completed'
                          ? 'bg-emerald-500'
                          : 'bg-rose-600'
                      }`}
                      style={{ width: `${u.progressPct}%` }}
                    />
                  </div>
                  {u.errorMessage && <p className="mt-1 text-[11px] text-rose-400">{u.errorMessage}</p>}
                </div>
                {u.status === 'uploading' && (
                  <button
                    type="button"
                    onClick={() => cancelMediaUpload(u.localId)}
                    className="rounded-lg border border-rose-500/40 px-2.5 py-1 text-[11px] font-semibold text-rose-400"
                  >
                    Cancelar
                  </button>
                )}
                {(u.status === 'error' || u.status === 'cancelled') && (
                  <button
                    type="button"
                    onClick={() => {
                      const d = pendingDrafts.find((x) => x.localId === u.localId);
                      if (d) void runSingleUpload(d);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Reintentar
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Folders + Filters + Search */}
      <div className={`rounded-2xl border p-4 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedFolder('all')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                selectedFolder === 'all'
                  ? 'bg-rose-600 text-white'
                  : isDark
                  ? 'bg-[#0B0E14] text-slate-300 hover:bg-[#182032]'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Todas ({assets.length})
            </button>
            {folders.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSelectedFolder(f.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  selectedFolder === f.id
                    ? 'bg-rose-600 text-white'
                    : isDark
                    ? 'bg-[#0B0E14] text-slate-300 hover:bg-[#182032]'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {f.name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <input
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Nueva carpeta..."
              className={`${inputCls} w-36`}
            />
            <button
              type="button"
              onClick={() => {
                if (!newFolderName.trim()) return;
                onCreateFolder(newFolderName.trim());
                setNewFolderName('');
              }}
              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200/90 hover:bg-slate-100'
              }`}
            >
              <FolderPlus className="h-3.5 w-3.5" />
              Crear
            </button>
          </div>
        </div>

        <div className={`mt-3 flex flex-wrap items-center gap-2 border-t pt-3 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
          <div className="relative min-w-[220px] flex-1">
            <Search className={`absolute left-3 top-2 h-3.5 w-3.5 ${mutedCls}`} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por título, archivo, etiqueta o deporte..."
              className={`${inputCls} w-full pl-8`}
            />
          </div>
          {(['all', 'image', 'video', 'gif', 'pdf'] as const).map((tp) => (
            <button
              key={tp}
              type="button"
              onClick={() => setTypeFilter(tp)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                typeFilter === tp
                  ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                  : isDark
                  ? 'border-white/[0.08] text-slate-300'
                  : 'border-slate-200/90 text-slate-700'
              }`}
            >
              {tp === 'all'
                ? 'Todos'
                : tp === 'image'
                ? 'Imágenes'
                : tp === 'video'
                ? 'Videos'
                : tp === 'gif'
                ? 'GIFs'
                : 'PDFs'}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setFavoritesOnly((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
              favoritesOnly
                ? 'border-amber-500 bg-amber-500/15 text-amber-400'
                : isDark
                ? 'border-white/[0.08] text-slate-300'
                : 'border-slate-200/90 text-slate-700'
            }`}
          >
            <Star className="h-3.5 w-3.5" />
            Favoritos
          </button>
        </div>
      </div>

      {/* Assets Grid */}
      {filteredAssets.length === 0 ? (
        <div className={`rounded-2xl border border-dashed p-12 text-center text-xs ${mutedCls} ${isDark ? 'border-white/[0.10]' : 'border-slate-200'}`}>
          No hay archivos multimedia en esta vista todavía. Sube imágenes, videos, GIFs o PDFs arriba.
        </div>
      ) : (
        <div className="space-y-4">
          <CrimsonSectionBanner
            icon={<Film className="h-4 w-4" />}
            title={`Galería Multimedia (${filteredAssets.length})`}
            subtitle="Recursos listos para vincular en bloques, sesiones y ejercicios"
            helpId="planificaciones.galeria_media"
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredAssets.map((asset, idx) => {
              const url = resolvedUrls[asset.id] || asset.downloadUrl;
              const neonColors = ['#2E8B6D', '#C96846', '#3B7DDD', '#735EC2', '#C83246', '#C68A32'];
              const neon = neonColors[idx % neonColors.length];
              return (
                <div
                  key={asset.id}
                  style={{ '--neon-accent': neon } as React.CSSProperties}
                  className={`group flex flex-col overflow-hidden ${cardCls}`}
                >
                  <button
                    type="button"
                    onClick={() => setViewerAsset(asset)}
                    className="relative h-44 w-full overflow-hidden bg-black/50 text-left cursor-pointer"
                  >
                    {(asset.mediaType === 'image' || asset.mediaType === 'gif') && (
                      <img src={url} alt={asset.title} referrerPolicy="no-referrer" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    )}
                    {asset.mediaType === 'video' && (
                      <div className="relative h-full w-full">
                        <video src={url} className="h-full w-full object-cover" muted />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-600 text-white shadow-lg">
                            <Play className="h-5 w-5 fill-white" />
                          </div>
                        </div>
                      </div>
                    )}
                    {asset.mediaType === 'pdf' && (
                      <div className="flex h-full flex-col items-center justify-center gap-2 bg-slate-900/90 text-rose-400">
                        <FileText className="h-10 w-10" />
                        <span className="font-mono text-xs font-bold uppercase">Documento PDF</span>
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-0 sp-card-visual-scrim opacity-75" />
                    <span className="absolute left-2.5 top-2.5 rounded-md bg-black/75 border border-white/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                      {asset.mediaType}
                    </span>
                  </button>

                  <div className="flex flex-1 flex-col justify-between p-3.5">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="truncate font-display text-sm font-extrabold">{asset.title}</h4>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateAssetMeta(asset.id, { isFavorite: !asset.isFavorite })
                          }
                          className={`cursor-pointer ${asset.isFavorite ? 'text-amber-400' : mutedCls}`}
                        >
                          <Star className={`h-4 w-4 ${asset.isFavorite ? 'fill-amber-400' : ''}`} />
                        </button>
                      </div>
                      <p className={`mt-0.5 truncate text-[11px] ${mutedCls}`}>
                        {formatBytes(asset.sizeBytes)} · {asset.sport}
                      </p>
                      {asset.tags.length > 0 && (
                        <p className="mt-1 truncate font-mono text-[10px] text-rose-500">
                          #{asset.tags.join(' #')}
                        </p>
                      )}
                    </div>

                    <div className={`mt-3 flex items-center justify-between border-t pt-2.5 text-xs ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
                      <button
                        type="button"
                        onClick={() => setViewerAsset(asset)}
                        className="font-semibold text-rose-500 hover:underline cursor-pointer"
                      >
                        Abrir Visor
                      </button>
                      <div className="flex items-center gap-1.5">
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => onDeleteAsset(asset)}
                            className="rounded-lg p-1 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            title="Eliminar archivo"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setViewerAsset(asset)}
                          style={{ '--neon-accent': neon } as React.CSSProperties}
                          className="sp-neon-arrow-btn h-7 w-7 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
                          title="Abrir archivo"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Unified Pro Fullscreen Media Lightbox (Images, GIFs, Videos & PDF) */}
      {viewerAsset && (() => {
        const galleryItems: ExerciseMediaItem[] = filteredAssets
          .map((a): ExerciseMediaItem => ({
            id: a.id,
            kind: a.mediaType,
            url: resolvedUrls[a.id] || a.downloadUrl,
            title: a.title || a.fileName,
            subtitle: `${a.fileName} · ${formatBytes(a.sizeBytes)} · ${a.uploadedByName}`,
          }))
          .filter((it) => Boolean(it.url));
        const activeIdx = Math.max(
          0,
          galleryItems.findIndex((it) => it.id === viewerAsset.id)
        );
        return (
          <ExerciseMediaLightboxModal
            isOpen={Boolean(viewerAsset)}
            title={viewerAsset.title || viewerAsset.fileName}
            subtitle={`${viewerAsset.sport || 'Multimedia'} · ${formatBytes(viewerAsset.sizeBytes)}`}
            items={
              galleryItems.length > 0
                ? galleryItems
                : [
                    {
                      id: viewerAsset.id,
                      kind: viewerAsset.mediaType,
                      url: resolvedUrls[viewerAsset.id] || viewerAsset.downloadUrl,
                      title: viewerAsset.title,
                    },
                  ]
            }
            initialIndex={activeIdx}
            onClose={() => setViewerAsset(null)}
          />
        );
      })()}
    </div>
  );
};

interface MediaPickerModalProps {
  isOpen: boolean;
  isDark: boolean;
  assets: PlanningMediaAsset[];
  selectedAssetIds: string[];
  onClose: () => void;
  onToggleAsset: (assetId: string) => void;
  onGoToMediaCenter: () => void;
}

export const MediaPickerModal: React.FC<MediaPickerModalProps> = ({
  isOpen,
  isDark,
  assets,
  selectedAssetIds,
  onClose,
  onToggleAsset,
  onGoToMediaCenter,
}) => {
  const [search, setSearch] = useState('');
  if (!isOpen) return null;

  const filtered = assets.filter((a) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      a.title.toLowerCase().includes(q) ||
      a.fileName.toLowerCase().includes(q) ||
      a.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  const modalBg = isDark
    ? 'bg-[#121722] border-white/[0.12] text-slate-100'
    : 'bg-white border-slate-200/80 text-slate-900';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className={`w-full max-w-3xl overflow-hidden rounded-2xl border shadow-2xl ${modalBg}`}>
        <div className={`flex items-center justify-between border-b px-5 py-4 ${isDark ? 'border-white/[0.08]' : 'border-slate-200/80'}`}>
          <div className="flex items-center gap-2">
            <Film className="h-5 w-5 text-rose-500" />
            <h3 className="font-display text-sm font-bold">
              Reutilizar Archivos del Centro Multimedia ({selectedAssetIds.length} vinculados)
            </h3>
          </div>
          <button type="button" onClick={onClose} className={`rounded-lg p-1 ${isDark ? 'hover:bg-[#182032]' : 'hover:bg-slate-100'}`}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar archivo multimedia para vincular..."
              className={`flex-1 rounded-xl border px-3 py-2 text-xs focus:border-rose-500 focus:outline-none ${
                isDark ? 'border-white/[0.10] bg-[#0B0E14] text-white' : 'border-slate-200/90 bg-white'
              }`}
            />
            <button
              type="button"
              onClick={() => {
                onClose();
                onGoToMediaCenter();
              }}
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-600 hover:text-white transition"
            >
              Subir Nuevo en Centro Multimedia
            </button>
          </div>

          <div className="max-h-[52vh] space-y-2 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">
                No hay archivos disponibles. Sube archivos en el Centro Multimedia para reutilizarlos sin duplicar espacio.
              </p>
            ) : (
              filtered.map((a) => {
                const checked = selectedAssetIds.includes(a.id);
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => onToggleAsset(a.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left text-xs transition ${
                      checked
                        ? 'border-rose-500 bg-rose-500/10'
                        : isDark
                        ? 'border-white/[0.08] bg-[#0B0E14] hover:bg-[#182032]'
                        : 'border-slate-200/80 bg-slate-50 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className={`rounded-lg p-2 text-rose-500 ${isDark ? 'bg-[#182032]' : 'bg-white border border-slate-200/80'}`}>
                        {a.mediaType === 'pdf' ? (
                          <FileText className="h-4 w-4" />
                        ) : a.mediaType === 'video' ? (
                          <Film className="h-4 w-4" />
                        ) : (
                          <ImageIcon className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-bold">{a.title}</p>
                        <p className="truncate text-[11px] text-slate-400">
                          {a.mediaType.toUpperCase()} · {formatBytes(a.sizeBytes)} · {a.sport}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full border ${
                        checked
                          ? 'border-rose-600 bg-rose-600 text-white'
                          : 'border-slate-600'
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
