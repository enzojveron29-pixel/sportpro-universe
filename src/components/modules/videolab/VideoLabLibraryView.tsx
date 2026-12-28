import React, { useMemo, useRef, useState } from 'react';
import {
  Archive,
  Clock,
  Copy,
  Edit3,
  Film,
  Folder,
  FolderInput,
  FolderPlus,
  HardDrive,
  Link2,
  Play,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  VideoLabEventKind,
  VideoLabFolder,
  VideoLabSportKind,
  VideoLabVideoAsset,
  VideoLabVisibility,
} from '../../../types/videolab';
import { VideoLabPermissions } from '../../../lib/videolabPermissions';
import {
  ServerStorageStatus,
  extractVideoThumbnailAndDuration,
  formatBytesCompact,
  uploadVideoChunked,
} from '../../../lib/videolabStorage';
import { detectVideoSourceType, extractYouTubeVideoId, formatTimecode } from '../../../lib/videoLabUtils';

interface VideoLabLibraryViewProps {
  institutionId: string;
  institutionName: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  permissions: VideoLabPermissions;
  videos: VideoLabVideoAsset[];
  folders: VideoLabFolder[];
  disciplines: string[];
  categories: Array<{ id: string; name: string }>;
  athletes: Array<{ id: string; fullName: string; categoryName: string }>;
  activeVideoId: string;
  storageStatus: ServerStorageStatus;
  onSelectVideo: (videoId: string, openPlayer?: boolean) => void;
  onAddVideo: (video: VideoLabVideoAsset) => void;
  onUpdateVideo: (videoId: string, patch: Partial<VideoLabVideoAsset>) => void;
  onDuplicateVideo: (videoId: string) => void;
  onDeleteVideo: (video: VideoLabVideoAsset) => void;
  onCreateFolder: (name: string, color: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onRefreshStorage: () => void;
  onNotify: (msg: string) => void;
}

const SPORT_KINDS: VideoLabSportKind[] = ['Fútbol', 'Básquet', 'Vóley', 'Hockey', 'Rugby', 'Tenis', 'Multideporte'];

export const VideoLabLibraryView: React.FC<VideoLabLibraryViewProps> = ({
  institutionId,
  institutionName,
  actorUid,
  actorName,
  actorRole,
  permissions,
  videos,
  folders,
  disciplines,
  categories,
  athletes,
  activeVideoId,
  storageStatus,
  onSelectVideo,
  onAddVideo,
  onUpdateVideo,
  onDuplicateVideo,
  onDeleteVideo,
  onCreateFolder,
  onDeleteFolder,
  onRefreshStorage,
  onNotify,
}) => {
  const [viewMode, setViewMode] = useState<'all' | 'favorites' | 'recents' | 'archived'>('all');
  const [selectedFolderId, setSelectedFolderId] = useState<string>('all');
  const [disciplineFilter, setDisciplineFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [seasonFilter, setSeasonFilter] = useState<string>('all');
  const [eventKindFilter, setEventKindFilter] = useState<'all' | VideoLabEventKind>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [editingVideo, setEditingVideo] = useState<VideoLabVideoAsset | null>(null);
  const [deleteConfirmVideo, setDeleteConfirmVideo] = useState<VideoLabVideoAsset | null>(null);

  // New folder state
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderColor, setNewFolderColor] = useState('#3B7DDD');

  // Upload / Import state
  const [uploadSourceMode, setUploadSourceMode] = useState<'file' | 'url' | 'sim'>('file');
  const [pickedFile, setPickedFile] = useState<File | null>(null);
  const [externalUrl, setExternalUrl] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formDiscipline, setFormDiscipline] = useState(disciplines[0] || 'Fútbol');
  const [formSportKind, setFormSportKind] = useState<VideoLabSportKind>('Fútbol');
  const [formCategory, setFormCategory] = useState(categories[0]?.name || 'Primera División');
  const [formTeamName, setFormTeamName] = useState('Plantel Superior');
  const [formSeason, setFormSeason] = useState(String(new Date().getFullYear()));
  const [formEventKind, setFormEventKind] = useState<VideoLabEventKind>('Partido');
  const [formDateISO, setFormDateISO] = useState(new Date().toISOString().slice(0, 10));
  const [formOpponent, setFormOpponent] = useState('');
  const [formCompetition, setFormCompetition] = useState('');
  const [formScoreline, setFormScoreline] = useState('');
  const [formTags, setFormTags] = useState('');
  const [formFolderId, setFormFolderId] = useState<string>(folders[0]?.id || '');
  const [formVisibility, setFormVisibility] = useState<VideoLabVisibility>('team');
  const [formAllowedAthletes, setFormAllowedAthletes] = useState<string[]>([]);

  const [uploading, setUploading] = useState(false);
  const [uploadProgressPct, setUploadProgressPct] = useState(0);
  const [uploadProgressLabel, setUploadProgressLabel] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const uniqueSeasons = useMemo(
    () => Array.from(new Set(videos.map((v) => v.season).filter(Boolean))).sort().reverse(),
    [videos]
  );

  const recentVideos = useMemo(
    () =>
      [...videos]
        .filter((v) => !v.archived && v.lastOpenedAtISO)
        .sort((a, b) => (b.lastOpenedAtISO || '').localeCompare(a.lastOpenedAtISO || ''))
        .slice(0, 4),
    [videos]
  );

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return videos
      .filter((v) => {
        if (viewMode === 'archived') {
          if (!v.archived) return false;
        } else {
          if (v.archived) return false;
        }
        if (viewMode === 'favorites' && !v.isFavorite) return false;
        if (selectedFolderId !== 'all' && v.folderId !== selectedFolderId) return false;
        if (disciplineFilter !== 'all' && v.discipline !== disciplineFilter) return false;
        if (categoryFilter !== 'all' && v.categoryName !== categoryFilter) return false;
        if (seasonFilter !== 'all' && v.season !== seasonFilter) return false;
        if (eventKindFilter !== 'all' && v.eventKind !== eventKindFilter) return false;
        if (!q) return true;
        return (
          v.title.toLowerCase().includes(q) ||
          v.opponent.toLowerCase().includes(q) ||
          v.teamName.toLowerCase().includes(q) ||
          v.dateISO.includes(q) ||
          v.competition.toLowerCase().includes(q) ||
          v.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) =>
        viewMode === 'recents'
          ? (b.lastOpenedAtISO || b.updatedAtISO).localeCompare(a.lastOpenedAtISO || a.updatedAtISO)
          : b.updatedAtISO.localeCompare(a.updatedAtISO)
      );
  }, [
    videos,
    viewMode,
    selectedFolderId,
    disciplineFilter,
    categoryFilter,
    seasonFilter,
    eventKindFilter,
    searchQuery,
  ]);

  const localUsedBytes = useMemo(
    () => videos.reduce((acc, v) => acc + (v.sizeBytes || 0), 0),
    [videos]
  );

  const displayUsedBytes = storageStatus.reachable ? storageStatus.usedBytes : localUsedBytes;
  const quotaPct = Math.min(100, Math.round((displayUsedBytes / Math.max(1, storageStatus.quotaBytes)) * 100));

  const resetUploadForm = () => {
    setPickedFile(null);
    setExternalUrl('');
    setFormTitle('');
    setFormDescription('');
    setFormOpponent('');
    setFormCompetition('');
    setFormScoreline('');
    setFormTags('');
    setUploadError(null);
    setUploadProgressPct(0);
    setUploadProgressLabel('');
  };

  const handleSubmitNewVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);

    if (!formTitle.trim()) {
      setUploadError('Ingresa un título para el video.');
      return;
    }

    const now = new Date().toISOString();
    const parsedTags = formTags
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (uploadSourceMode === 'file') {
      if (!pickedFile) {
        setUploadError('Selecciona un archivo de video desde tu dispositivo.');
        return;
      }
      setUploading(true);
      setUploadProgressPct(2);
      setUploadProgressLabel('Extrayendo miniatura y metadatos...');
      const ac = new AbortController();
      abortControllerRef.current = ac;

      try {
        const meta = await extractVideoThumbnailAndDuration(pickedFile);
        setUploadProgressLabel('Guardando video...');

        const uploaded = await uploadVideoChunked({
          file: pickedFile,
          institutionId,
          actorUid,
          actorRole,
          visibility: formVisibility,
          allowedAthleteIds: formAllowedAthletes,
          signal: ac.signal,
          onProgress: (pct, bytes, total) => {
            setUploadProgressPct(pct);
            setUploadProgressLabel(
              `Subiendo fragmentos: ${formatBytesCompact(bytes)} / ${formatBytesCompact(total)} (${pct}%)`
            );
          },
        });

        const asset: VideoLabVideoAsset = {
          id: `vl_vid_${Date.now()}`,
          institutionId,
          folderId: formFolderId || undefined,
          title: formTitle.trim(),
          description: formDescription.trim(),
          discipline: formDiscipline,
          sportKind: formSportKind,
          categoryName: formCategory,
          teamName: formTeamName.trim() || formCategory,
          season: formSeason.trim() || String(new Date().getFullYear()),
          eventKind: formEventKind,
          dateISO: formDateISO,
          opponent: formOpponent.trim() || 'Rival',
          competition: formCompetition.trim() || formEventKind,
          scoreline: formScoreline.trim() || '—',
          tags: parsedTags,
          isFavorite: false,
          archived: false,
          lastOpenedAtISO: now,
          storageMode: uploaded.storageMode,
          localMediaKey: uploaded.localMediaKey,
          storagePath: uploaded.storagePath,
          mimeType: pickedFile.type || 'video/mp4',
          sizeBytes: pickedFile.size,
          durationSec: meta.durationSec,
          fps: 25,
          aspectRatio: 'auto',
          visibility: formVisibility,
          allowedAthleteIds: formAllowedAthletes,
          thumbnailDataUrl: meta.thumbnailDataUrl,
          analystName: actorName,
          createdAtISO: now,
          updatedAtISO: now,
        };

        onAddVideo(asset);
        onRefreshStorage();
        setUploading(false);
        setUploadModalOpen(false);
        resetUploadForm();
        onNotify(uploaded.storageMode === 'supabase' ? `Video "${asset.title}" guardado en Supabase.` : `Video "${asset.title}" guardado en este dispositivo.`);
      } catch (err) {
        setUploading(false);
        setUploadError(err instanceof Error ? err.message : 'Error al subir el video.');
      }
      return;
    }

    if (uploadSourceMode === 'url') {
      const cleanUrl = externalUrl.trim();
      if (!cleanUrl) {
        setUploadError('Pega una URL válida de video (MP4/WebM) o enlace de YouTube.');
        return;
      }
      const detected = detectVideoSourceType(cleanUrl);
      const ytId = extractYouTubeVideoId(cleanUrl) || undefined;
      const asset: VideoLabVideoAsset = {
        id: `vl_vid_${Date.now()}`,
        institutionId,
        folderId: formFolderId || undefined,
        title: formTitle.trim(),
        description: formDescription.trim(),
        discipline: formDiscipline,
        sportKind: formSportKind,
        categoryName: formCategory,
        teamName: formTeamName.trim() || formCategory,
        season: formSeason.trim() || String(new Date().getFullYear()),
        eventKind: formEventKind,
        dateISO: formDateISO,
        opponent: formOpponent.trim() || 'Rival',
        competition: formCompetition.trim() || formEventKind,
        scoreline: formScoreline.trim() || '—',
        tags: parsedTags,
        isFavorite: false,
        archived: false,
        lastOpenedAtISO: now,
        storageMode: detected === 'youtube' ? 'youtube' : 'external_url',
        streamUrl: detected === 'youtube' ? undefined : cleanUrl,
        youtubeId: ytId,
        mimeType: 'video/mp4',
        sizeBytes: 0,
        durationSec: 2700,
        fps: 25,
        aspectRatio: '16:9',
        visibility: formVisibility,
        allowedAthleteIds: formAllowedAthletes,
        analystName: actorName,
        createdAtISO: now,
        updatedAtISO: now,
      };
      onAddVideo(asset);
      setUploadModalOpen(false);
      resetUploadForm();
      onNotify(`Enlace multimedia "${asset.title}" incorporado.`);
      return;
    }

    // Tactical sim canvas session
    const asset: VideoLabVideoAsset = {
      id: `vl_vid_${Date.now()}`,
      institutionId,
      folderId: formFolderId || undefined,
      title: formTitle.trim(),
      description: formDescription.trim(),
      discipline: formDiscipline,
      sportKind: formSportKind,
      categoryName: formCategory,
      teamName: formTeamName.trim() || formCategory,
      season: formSeason.trim() || String(new Date().getFullYear()),
      eventKind: formEventKind,
      dateISO: formDateISO,
      opponent: formOpponent.trim() || 'Rival',
      competition: formCompetition.trim() || formEventKind,
      scoreline: formScoreline.trim() || '—',
      tags: parsedTags,
      isFavorite: false,
      archived: false,
      lastOpenedAtISO: now,
      storageMode: 'tactical_sim',
      mimeType: 'video/mp4',
      sizeBytes: 0,
      durationSec: 2700,
      fps: 25,
      aspectRatio: '16:9',
      visibility: formVisibility,
      allowedAthleteIds: formAllowedAthletes,
      analystName: actorName,
      createdAtISO: now,
      updatedAtISO: now,
    };
    onAddVideo(asset);
    setUploadModalOpen(false);
    resetUploadForm();
    onNotify(`Sesión táctica "${asset.title}" creada.`);
  };

  return (
    <div className="space-y-4">
      {/* Top Library Header & Storage Quota */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Film className="w-4 h-4 text-[#C83246]" />
            <h2 className="text-base font-bold text-white">Biblioteca Multimedia · {institutionName}</h2>
          </div>
          <p className="text-xs text-slate-400">
            Organización por institución, disciplina, categoría, equipo, temporada y carpetas personalizadas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Storage quota gauge */}
          <div className="px-3 py-2 rounded-xl border border-white/[0.08] bg-[#0B0F17] min-w-[210px]">
            <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <HardDrive className="w-3.5 h-3.5 text-[#3B7DDD]" />
                Almacenamiento
              </span>
              <span className="font-mono tabular-nums text-slate-400">
                {formatBytesCompact(displayUsedBytes)} / {formatBytesCompact(storageStatus.quotaBytes)}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full transition-all ${quotaPct > 85 ? 'bg-[#C83246]' : 'bg-[#3B7DDD]'}`}
                style={{ width: `${Math.max(2, quotaPct)}%` }}
              />
            </div>
          </div>

          {permissions.canManageFolders && (
            <button
              type="button"
              onClick={() => setFolderModalOpen(true)}
              className="px-3 py-2 rounded-xl border border-white/[0.12] bg-[#161E2E] hover:bg-[#1E283D] text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>Nueva Carpeta</span>
            </button>
          )}

          {permissions.canUploadVideos && (
            <button
              type="button"
              onClick={() => setUploadModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-[#C83246] hover:bg-[#B22B3D] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Subir / Importar Video</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick Recents Strip */}
      {recentVideos.length > 0 && viewMode === 'all' && (
        <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2.5">
            <Clock className="w-3.5 h-3.5 text-[#3B7DDD]" />
            <span>Videos Recientes</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
            {recentVideos.map((v) => (
              <button
                key={`rec_${v.id}`}
                type="button"
                onClick={() => onSelectVideo(v.id, true)}
                className={`p-2.5 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                  v.id === activeVideoId
                    ? 'border-[#3B7DDD] bg-[#182338]'
                    : 'border-white/[0.08] bg-[#0B0F17] hover:border-white/20'
                }`}
              >
                <div className="w-14 h-9 rounded-lg bg-[#161E2E] overflow-hidden shrink-0 flex items-center justify-center border border-white/10">
                  {v.thumbnailDataUrl ? (
                    <img src={v.thumbnailDataUrl} alt={v.title} className="w-full h-full object-cover" />
                  ) : (
                    <Play className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-white truncate">{v.title}</p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {v.categoryName} · {v.dateISO}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Split: Folder Tree + Filter Bar & Video Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Folder & Quick Filter Tree */}
        <div className="lg:col-span-3 rounded-2xl border border-white/[0.08] bg-[#111722] p-3.5 space-y-4 h-fit">
          <div className="space-y-1">
            <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-2 pb-1">
              Vistas Rápidas
            </p>
            {[
              { id: 'all', label: 'Todos los Videos', count: videos.filter((v) => !v.archived).length },
              { id: 'favorites', label: 'Favoritos', count: videos.filter((v) => !v.archived && v.isFavorite).length },
              { id: 'recents', label: 'Abiertos Recientemente', count: recentVideos.length },
              { id: 'archived', label: 'Archivados', count: videos.filter((v) => v.archived).length },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setViewMode(item.id as typeof viewMode)}
                className={`w-full px-2.5 py-2 rounded-xl text-xs flex items-center justify-between cursor-pointer transition-colors ${
                  viewMode === item.id
                    ? 'bg-[#1A2436] text-white font-semibold border border-white/10'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.03]'
                }`}
              >
                <span>{item.label}</span>
                <span className="font-mono tabular-nums text-[11px] text-slate-400">{item.count}</span>
              </button>
            ))}
          </div>

          <div className="border-t border-white/[0.08] pt-3 space-y-1">
            <div className="flex items-center justify-between px-2 pb-1">
              <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Carpetas</p>
              {permissions.canManageFolders && (
                <button
                  type="button"
                  onClick={() => setFolderModalOpen(true)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                  title="Crear carpeta"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSelectedFolderId('all')}
              className={`w-full px-2.5 py-2 rounded-xl text-xs flex items-center justify-between cursor-pointer ${
                selectedFolderId === 'all'
                  ? 'bg-[#1A2436] text-white font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.03]'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Folder className="w-3.5 h-3.5 text-slate-400" />
                Todas las Carpetas
              </span>
            </button>
            {folders.map((f) => {
              const count = videos.filter((v) => !v.archived && v.folderId === f.id).length;
              return (
                <div key={f.id} className="group flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setSelectedFolderId(f.id)}
                    className={`flex-1 px-2.5 py-2 rounded-xl text-xs flex items-center justify-between cursor-pointer ${
                      selectedFolderId === f.id
                        ? 'bg-[#1A2436] text-white font-semibold'
                        : 'text-slate-400 hover:text-white hover:bg-white/[0.03]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <Folder className="w-3.5 h-3.5 shrink-0" style={{ color: f.color }} />
                      <span className="truncate">{f.name}</span>
                    </span>
                    <span className="font-mono tabular-nums text-[11px]">{count}</span>
                  </button>
                  {permissions.canManageFolders && (
                    <button
                      type="button"
                      onClick={() => onDeleteFolder(f.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                      title="Eliminar carpeta"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Filter Toolbar & Video Cards */}
        <div className="lg:col-span-9 space-y-3">
          <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-3 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-2.5">
            <div className="xl:col-span-2 relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nombre, fecha, rival o etiqueta..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-white placeholder:text-slate-500"
              />
            </div>

            <select
              value={disciplineFilter}
              onChange={(e) => setDisciplineFilter(e.target.value)}
              className="px-2.5 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-slate-200"
            >
              <option value="all">Todas las disciplinas</option>
              {disciplines.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-slate-200"
            >
              <option value="all">Todas las categorías</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={seasonFilter}
              onChange={(e) => setSeasonFilter(e.target.value)}
              className="px-2.5 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-slate-200"
            >
              <option value="all">Todas las temporadas</option>
              {uniqueSeasons.map((s) => (
                <option key={s} value={s}>
                  Temporada {s}
                </option>
              ))}
            </select>

            <select
              value={eventKindFilter}
              onChange={(e) => setEventKindFilter(e.target.value as 'all' | VideoLabEventKind)}
              className="px-2.5 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-slate-200"
            >
              <option value="all">Partido o Entreno</option>
              <option value="Partido">Partido</option>
              <option value="Entrenamiento">Entrenamiento</option>
              <option value="Scouting">Scouting</option>
              <option value="Otro">Otro</option>
            </select>
          </div>

          {filteredVideos.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-10 text-center space-y-2">
              <Film className="w-8 h-8 text-slate-500 mx-auto" />
              <p className="text-sm font-semibold text-white">No hay videos para los filtros seleccionados</p>
              <p className="text-xs text-slate-400">
                Sube un partido o entrenamiento o ajusta el filtro de búsqueda.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {filteredVideos.map((v) => {
                const isSelected = v.id === activeVideoId;
                return (
                  <div
                    key={v.id}
                    className={`rounded-2xl border overflow-hidden flex flex-col transition-colors bg-[#111722] ${
                      isSelected ? 'border-[#3B7DDD]' : 'border-white/[0.08] hover:border-white/20'
                    }`}
                  >
                    {/* Preview Header */}
                    <div
                      onClick={() => onSelectVideo(v.id, true)}
                      className="relative aspect-video bg-[#080B11] cursor-pointer group overflow-hidden"
                    >
                      {v.thumbnailDataUrl ? (
                        <img src={v.thumbnailDataUrl} alt={v.title} className="w-full h-full object-cover" />
                      ) : v.youtubeId ? (
                        <img
                          src={`https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`}
                          alt={v.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 bg-gradient-to-br from-[#0F1824] to-[#080B11]">
                          <Film className="w-7 h-7 mb-1 opacity-60" />
                          <span className="text-[10px] font-mono uppercase">
                            {v.storageMode === 'tactical_sim' ? `Simulador ${v.sportKind}` : v.storageMode}
                          </span>
                        </div>
                      )}

                      <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <span className="px-3 py-1.5 rounded-xl bg-[#C83246] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-lg">
                          <Play className="w-3.5 h-3.5" />
                          Abrir en VideoLab
                        </span>
                      </div>

                      <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-[11px] font-mono tabular-nums text-white">
                        {formatTimecode(v.durationSec)}
                      </div>

                      <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 text-[10px] font-medium text-slate-200 border border-white/10">
                        {v.eventKind} · {v.discipline}
                      </div>

                      {permissions.canEditVideoMetadata && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateVideo(v.id, { isFavorite: !v.isFavorite });
                          }}
                          className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/70 text-slate-200 hover:text-amber-400 cursor-pointer"
                          title="Marcar favorito"
                        >
                          <Star className={`w-3.5 h-3.5 ${v.isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
                        </button>
                      )}
                    </div>

                    {/* Metadata Body */}
                    <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-white leading-snug line-clamp-2">{v.title}</h3>
                          {v.scoreline && v.scoreline !== '—' && (
                            <span className="px-2 py-0.5 rounded bg-[#182132] border border-white/10 text-[11px] font-mono tabular-nums text-slate-200 shrink-0">
                              {v.scoreline}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400">
                          {v.categoryName} · {v.opponent ? `vs ${v.opponent}` : v.teamName} · {v.dateISO}
                        </p>
                        {v.description && (
                          <p className="text-xs text-slate-300/90 line-clamp-2">{v.description}</p>
                        )}
                        {v.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {v.tags.slice(0, 4).map((tag) => (
                              <span
                                key={tag}
                                className="px-1.5 py-0.5 rounded bg-[#0B0F17] border border-white/[0.08] text-[10px] text-slate-300"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Card Footer Actions */}
                      <div className="pt-2.5 border-t border-white/[0.07] flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono text-slate-400">
                          {v.sizeBytes > 0 ? formatBytesCompact(v.sizeBytes) : 'Stream/Sim'} ·{' '}
                          {v.visibility === 'staff'
                            ? 'Solo Staff'
                            : v.visibility === 'team'
                            ? 'Plantel'
                            : 'Atletas Sel.'}
                        </span>

                        <div className="flex items-center gap-1">
                          {permissions.canEditVideoMetadata && (
                            <>
                              <button
                                type="button"
                                onClick={() => setEditingVideo(v)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
                                title="Editar ficha / mover carpeta"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDuplicateVideo(v.id)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
                                title="Duplicar registro"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          {permissions.canArchiveOrDeleteVideos && (
                            <>
                              <button
                                type="button"
                                onClick={() => onUpdateVideo(v.id, { archived: !v.archived })}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-white/5 cursor-pointer"
                                title={v.archived ? 'Restaurar del archivo' : 'Archivar video'}
                              >
                                <Archive className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteConfirmVideo(v)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-white/5 cursor-pointer"
                                title="Eliminar video"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* NEW VIDEO / CHUNKED UPLOAD MODAL */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitNewVideo}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/[0.12] bg-[#111722] p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <h3 className="text-base font-bold text-white">Incorporar Video a VideoLab PRO</h3>
                <p className="text-xs text-slate-400">
                  Carga fragmentada de archivos grandes (MP4, WebM, MOV, MKV), enlaces o sesión táctica.
                </p>
              </div>
              <button
                type="button"
                disabled={uploading}
                onClick={() => {
                  setUploadModalOpen(false);
                  resetUploadForm();
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'file', label: 'Archivo Local (Chunked)', icon: Upload },
                { id: 'url', label: 'URL / YouTube', icon: Link2 },
                { id: 'sim', label: 'Sesión Táctica Canvas', icon: Film },
              ].map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setUploadSourceMode(m.id as typeof uploadSourceMode)}
                    className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                      uploadSourceMode === m.id
                        ? 'border-[#3B7DDD] bg-[#182338] text-white'
                        : 'border-white/[0.08] bg-[#0B0F17] text-slate-400'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            {uploadSourceMode === 'file' && (
              <label className="block rounded-xl border border-dashed border-white/20 bg-[#0B0F17] p-4 text-center cursor-pointer hover:border-[#3B7DDD]">
                <input
                  type="file"
                  accept="video/*,.mkv,.mov,.mp4,.webm,.m4v,.ogv"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    setPickedFile(f);
                    if (f && !formTitle) {
                      setFormTitle(f.name.replace(/\.[^/.]+$/, ''));
                    }
                  }}
                />
                <Upload className="w-6 h-6 text-[#3B7DDD] mx-auto mb-1.5" />
                <p className="text-xs font-semibold text-white">
                  {pickedFile
                    ? `${pickedFile.name} (${formatBytesCompact(pickedFile.size)})`
                    : 'Seleccionar video desde tu dispositivo (hasta 2 GB por archivo)'}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Subida por bloques de 4 MB con respaldo local offline y streaming Range.
                </p>
              </label>
            )}

            {uploadSourceMode === 'url' && (
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">URL Directa MP4/WebM o Enlace YouTube</label>
                <input
                  type="url"
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  placeholder="https://... o https://www.youtube.com/watch?v=..."
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-white"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Título del Video / Partido *</label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ej: Fecha 15 vs Club Atlético"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Carpeta Destino</label>
                <select
                  value={formFolderId}
                  onChange={(e) => setFormFolderId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-white"
                >
                  <option value="">Sin carpeta</option>
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Disciplina</label>
                <select
                  value={formDiscipline}
                  onChange={(e) => setFormDiscipline(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-white"
                >
                  {disciplines.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Cancha / Deporte (Sim & Mapas)</label>
                <select
                  value={formSportKind}
                  onChange={(e) => setFormSportKind(e.target.value as VideoLabSportKind)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-white"
                >
                  {SPORT_KINDS.map((sk) => (
                    <option key={sk} value={sk}>
                      {sk}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Categoría</label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Equipo / Plantel</label>
                <input
                  type="text"
                  value={formTeamName}
                  onChange={(e) => setFormTeamName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Tipo de Evento</label>
                <select
                  value={formEventKind}
                  onChange={(e) => setFormEventKind(e.target.value as VideoLabEventKind)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-white"
                >
                  <option value="Partido">Partido</option>
                  <option value="Entrenamiento">Entrenamiento</option>
                  <option value="Scouting">Scouting Rival</option>
                  <option value="Otro">Otro</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Temporada</label>
                  <input
                    type="text"
                    value={formSeason}
                    onChange={(e) => setFormSeason(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Fecha</label>
                  <input
                    type="date"
                    value={formDateISO}
                    onChange={(e) => setFormDateISO(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Rival</label>
                <input
                  type="text"
                  value={formOpponent}
                  onChange={(e) => setFormOpponent(e.target.value)}
                  placeholder="Ej: Atlético Austral"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Competición</label>
                  <input
                    type="text"
                    value={formCompetition}
                    onChange={(e) => setFormCompetition(e.target.value)}
                    placeholder="Liga Oficial"
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Resultado</label>
                  <input
                    type="text"
                    value={formScoreline}
                    onChange={(e) => setFormScoreline(e.target.value)}
                    placeholder="2 - 1"
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-white"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Etiquetas (separadas por coma)</label>
                <input
                  type="text"
                  value={formTags}
                  onChange={(e) => setFormTags(e.target.value)}
                  placeholder="presión alta, salida, córner"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Visibilidad y Permisos</label>
                <select
                  value={formVisibility}
                  onChange={(e) => setFormVisibility(e.target.value as VideoLabVisibility)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-white"
                >
                  <option value="staff">Solo Cuerpo Técnico / Staff</option>
                  <option value="team">Todo el Plantel</option>
                  <option value="shared_athletes">Deportistas Seleccionados</option>
                </select>
              </div>
            </div>

            {formVisibility === 'shared_athletes' && athletes.length > 0 && (
              <div className="rounded-xl border border-white/[0.08] bg-[#0B0F17] p-3">
                <p className="text-[11px] text-slate-400 mb-2">Autorizar deportistas específicos:</p>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {athletes.map((a) => {
                    const checked = formAllowedAthletes.includes(a.id);
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() =>
                          setFormAllowedAthletes((prev) =>
                            checked ? prev.filter((id) => id !== a.id) : [...prev, a.id]
                          )
                        }
                        className={`px-2 py-1 rounded-lg border text-[11px] cursor-pointer ${
                          checked
                            ? 'border-[#3B7DDD] bg-[#182338] text-white'
                            : 'border-white/10 text-slate-400'
                        }`}
                      >
                        {a.fullName}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Descripción</label>
              <textarea
                rows={2}
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Objetivos del análisis o notas de la sesión..."
                className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-white resize-none"
              />
            </div>

            {uploading && (
              <div className="rounded-xl border border-[#3B7DDD]/40 bg-[#0B0F17] p-3 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-200">
                  <span>{uploadProgressLabel}</span>
                  <button
                    type="button"
                    onClick={() => abortControllerRef.current?.abort()}
                    className="text-rose-400 hover:underline cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-[#3B7DDD] transition-all"
                    style={{ width: `${uploadProgressPct}%` }}
                  />
                </div>
              </div>
            )}

            {uploadError && (
              <div className="px-3 py-2 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs text-rose-300">
                {uploadError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-white/[0.08]">
              <button
                type="button"
                disabled={uploading}
                onClick={() => {
                  setUploadModalOpen(false);
                  resetUploadForm();
                }}
                className="px-4 py-2 rounded-xl border border-white/15 text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="px-4 py-2 rounded-xl bg-[#C83246] hover:bg-[#B22B3D] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
              >
                {uploading ? 'Subiendo...' : 'Guardar en Biblioteca'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CREATE FOLDER MODAL */}
      {folderModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl border border-white/[0.12] bg-[#111722] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Nueva Carpeta Personalizada</h3>
              <button
                type="button"
                onClick={() => setFolderModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Ej: Copa Libertadores / Microciclo 8"
              className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-white"
            />
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">Color:</span>
              {['#3B7DDD', '#2E8B6D', '#C68A32', '#C83246', '#735EC2'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNewFolderColor(c)}
                  className={`w-6 h-6 rounded-full cursor-pointer border-2 ${
                    newFolderColor === c ? 'border-white' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFolderModalOpen(false)}
                className="px-3 py-1.5 rounded-xl border border-white/15 text-xs text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!newFolderName.trim()) return;
                  onCreateFolder(newFolderName.trim(), newFolderColor);
                  setNewFolderName('');
                  setFolderModalOpen(false);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#3B7DDD] text-white text-xs font-semibold cursor-pointer"
              >
                Crear Carpeta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT METADATA / MOVE FOLDER MODAL */}
      {editingVideo && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl border border-white/[0.12] bg-[#111722] p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FolderInput className="w-4 h-4 text-[#3B7DDD]" />
                Editar Metadatos & Carpeta
              </h3>
              <button
                type="button"
                onClick={() => setEditingVideo(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <input
                type="text"
                value={editingVideo.title}
                onChange={(e) => setEditingVideo({ ...editingVideo, title: e.target.value })}
                placeholder="Título"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={editingVideo.folderId || ''}
                  onChange={(e) => setEditingVideo({ ...editingVideo, folderId: e.target.value || undefined })}
                  className="px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-white"
                >
                  <option value="">Sin carpeta</option>
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
                <select
                  value={editingVideo.visibility}
                  onChange={(e) =>
                    setEditingVideo({ ...editingVideo, visibility: e.target.value as VideoLabVisibility })
                  }
                  className="px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-white"
                >
                  <option value="staff">Solo Staff</option>
                  <option value="team">Plantel Completo</option>
                  <option value="shared_athletes">Atletas Seleccionados</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="date"
                  value={editingVideo.dateISO}
                  onChange={(e) => setEditingVideo({ ...editingVideo, dateISO: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-white"
                />
                <input
                  type="text"
                  value={editingVideo.opponent}
                  onChange={(e) => setEditingVideo({ ...editingVideo, opponent: e.target.value })}
                  placeholder="Rival"
                  className="px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-white"
                />
                <input
                  type="text"
                  value={editingVideo.scoreline}
                  onChange={(e) => setEditingVideo({ ...editingVideo, scoreline: e.target.value })}
                  placeholder="Resultado"
                  className="px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-white"
                />
              </div>
              <input
                type="text"
                value={editingVideo.tags.join(', ')}
                onChange={(e) =>
                  setEditingVideo({
                    ...editingVideo,
                    tags: e.target.value
                      .split(',')
                      .map((t) => t.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="Etiquetas separadas por coma"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-white"
              />
              <textarea
                rows={2}
                value={editingVideo.description}
                onChange={(e) => setEditingVideo({ ...editingVideo, description: e.target.value })}
                placeholder="Descripción..."
                className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-white resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingVideo(null)}
                className="px-3 py-1.5 rounded-xl border border-white/15 text-xs text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateVideo(editingVideo.id, editingVideo);
                  setEditingVideo(null);
                  onNotify('Ficha de video actualizada.');
                }}
                className="px-4 py-1.5 rounded-xl bg-[#C83246] text-white text-xs font-semibold cursor-pointer"
              >
                Guardar Cambios
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PERMISSIONED DELETE CONFIRMATION MODAL */}
      {deleteConfirmVideo && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl border border-rose-500/35 bg-[#111722] p-5 space-y-4">
            <h3 className="text-sm font-bold text-white">Confirmar Eliminación</h3>
            <p className="text-xs text-slate-300">
              ¿Eliminar definitivamente <strong>{deleteConfirmVideo.title}</strong>? Se borrarán el archivo de video y los marcadores asociados.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmVideo(null)}
                className="px-3 py-1.5 rounded-xl border border-white/15 text-xs text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteVideo(deleteConfirmVideo);
                  setDeleteConfirmVideo(null);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#C83246] text-white text-xs font-semibold cursor-pointer"
              >
                Eliminar Definitivamente
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
