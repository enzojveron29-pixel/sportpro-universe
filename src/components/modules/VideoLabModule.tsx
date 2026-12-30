import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cloudFileObjectUrl, deleteCloudFile } from '../../lib/cloudFiles';
import {
  Activity,
  BarChart3,
  Columns2,
  Compass,
  Download,
  Film,
  Flame,
  FolderOpen,
  LayoutGrid,
  ListVideo,
  Maximize2,
  Menu,
  Minimize2,
  MonitorPlay,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  ScanEye,
  Scissors,
  Shield,
  Sparkles,
  Tag,
  Target,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { useUnifiedCategoryRegistry } from '../../lib/unifiedCategorySync';
import { useCentralPersonasRegistry } from '../../lib/personasFirestore';
import {
  FieldCalibration,
  PlayerTrackTarget,
  TacticalLinkDistance,
  TelestrationToolPro,
  VideoLabBookmark,
  VideoLabCompilation,
  VideoLabEventClip,
  VideoLabNavSection,
  VideoLabPlayerDossier,
  VideoLabPlaylist,
  VideoLabReport,
  VideoLabReportFrame,
  VideoLabRivalDossier,
  VideoLabSetPieceRoutine,
  VideoLabTacticalAnalysis,
  VideoLabTagCategory,
  VideoLabTelestrationSequence,
  VideoLabTelestrationStroke,
  VideoLabTrackingSample,
  VideoLabVideoAsset,
  VideoLabWorkspaceState,
} from '../../types/videolab';
import {
  canViewerAccessClip,
  canViewerAccessCompilation,
  canViewerAccessPlaylist,
  canViewerAccessVideo,
  getVideoLabPermissions,
} from '../../lib/videolabPermissions';
import {
  ServerStorageStatus,
  deleteServerVideoFile,
  deleteVideoBlobLocal,
  drawTacticalBroadcastSimFrame,
  exportWorkspaceJSON,
  fetchServerVideoStorage,
  getVideoBlobUrlLocal,
  loadVideoLabWorkspace,
  loadVideoLabWorkspaceBackup,
  saveVideoLabWorkspace,
  updateServerVideoVisibility,
} from '../../lib/videolabStorage';
import {
  subscribeVideoLabWorkspaceFirestore,
  syncVideoLabWorkspaceToFirestore,
} from '../../lib/videolabFirestore';
import {
  VideoLabClip as LegacyClip,
  VideoLabPlaylist as LegacyPlaylist,
  VideoLabProject as LegacyProject,
  formatTimecode,
} from '../../lib/videoLabUtils';
import { VideoLabLibraryView } from './videolab/VideoLabLibraryView';
import { VideoLabProPlayer } from './videolab/VideoLabProPlayer';
import { VideoLabAnalysisDesk, VideoLabEventRail, DeskEventInput } from './videolab/VideoLabAnalysisDesk';
import {
  VideoLabTelestratorOverlay,
  VideoLabTelestratorToolbar,
} from './videolab/VideoLabTelestrator';
import { VideoLabClipTimeline } from './videolab/VideoLabClipTimeline';
import { VideoLabEventTagger } from './videolab/VideoLabEventTagger';
import { VideoLabTacticalWorkspace } from './videolab/VideoLabTacticalWorkspace';
import { VideoLabComparatorView } from './videolab/VideoLabComparatorView';
import { VideoLabStatsAndMapsView } from './videolab/VideoLabStatsAndMapsView';
import { VideoLabAIAssistantView } from './videolab/VideoLabAIAssistantView';
import { VideoLabPlaylistsAndReportsView } from './videolab/VideoLabPlaylistsAndReportsView';
import { VideoLabPresentationModal } from './videolab/VideoLabPresentationModal';
import {
  PlayerTrackingOverlay,
  TrackingOverlayMode,
} from './videolab/PlayerTrackingOverlay';
import { PlayerTrackingAIPanel } from './videolab/PlayerTrackingAIPanel';
import { VideoLabCollectivePanel } from './videolab/VideoLabCollectivePanel';
import { captureAnalysisFrame, extractBoxSignature } from '../../lib/playerTrackingAI';
import { Stage12CapabilityWorkbench } from './shared/Stage12CapabilityWorkbench';

interface NavItemDef {
  id: VideoLabNavSection;
  label: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
  staffOnly?: boolean;
}

const NAV_ITEMS: NavItemDef[] = [
  { id: 'biblioteca', label: 'Biblioteca Multimedia', group: 'Medios & Reproducción', icon: FolderOpen },
  { id: 'reproductor', label: 'Reproductor PRO', group: 'Medios & Reproducción', icon: MonitorPlay },
  { id: 'clips', label: 'Editor de Clips', group: 'Medios & Reproducción', icon: Scissors },
  { id: 'comparador', label: 'Comparador Multi-Video', group: 'Medios & Reproducción', icon: Columns2, staffOnly: true },

  { id: 'pizarra', label: 'Dibujo y Anotaciones', group: 'Pizarras & Eventos', icon: Pencil, staffOnly: true },
  { id: 'player_tracking', label: 'Player Tracking AI', group: 'Pizarras & Eventos', icon: ScanEye, staffOnly: true },
  { id: 'etiquetado', label: 'Etiquetado (21+)', group: 'Pizarras & Eventos', icon: Tag, staffOnly: true },
  { id: 'pelota_parada', label: 'Pelota Parada (ABP)', group: 'Pizarras & Eventos', icon: Target },

  { id: 'tactica', label: 'Análisis Táctico', group: 'Análisis Deportivo', icon: Compass, staffOnly: true },
  { id: 'colectivo', label: 'Análisis Colectivo', group: 'Análisis Deportivo', icon: Users, staffOnly: true },
  { id: 'jugador', label: 'Análisis Individual', group: 'Análisis Deportivo', icon: UserCheck },
  { id: 'rival', label: 'Scouting de Rivales', group: 'Análisis Deportivo', icon: Shield, staffOnly: true },

  { id: 'estadisticas', label: 'Estadísticas', group: 'Datos, IA & Salida', icon: BarChart3 },
  { id: 'mapas_tracking', label: 'Mapas & Tracking', group: 'Datos, IA & Salida', icon: Flame },
  { id: 'ia_vision', label: 'IA & Visión', group: 'Datos, IA & Salida', icon: Sparkles, staffOnly: true },
  { id: 'informes', label: 'Informes & PDF', group: 'Datos, IA & Salida', icon: LayoutGrid, staffOnly: true },
  { id: 'playlists', label: 'Playlists & Vestuario', group: 'Datos, IA & Salida', icon: ListVideo },
];

export const VideoLabModule: React.FC = () => {
  const {
    user,
    effectiveRole,
    activeAx02Role,
    activeInstitution,
    moduleItems,
    moduleHandoff,
    clearModuleHandoff,
    createModuleItem,
    openSmartQR,
  } = useSportPro();

  const [studioToast, setStudioToast] = useState<string | null>(null);
  const notify = useCallback((message: string) => {
    setStudioToast(message);
    window.setTimeout(() => {
      setStudioToast((prev) => (prev === message ? null : prev));
    }, 3400);
  }, []);

  const permissions = useMemo(
    () => getVideoLabPermissions(effectiveRole, activeAx02Role.code),
    [effectiveRole, activeAx02Role.code]
  );

  const { disciplines, categories } = useUnifiedCategoryRegistry(activeInstitution.id);
  const { persons } = useCentralPersonasRegistry(
    activeInstitution.id,
    user,
    effectiveRole,
    moduleItems
  );

  const athletes = useMemo(
    () =>
      persons
        .filter((p) => p.profileKind === 'Deportista' || p.profileKind === 'Socio Gym')
        .map((p) => ({
          id: p.id,
          fullName: p.fullName,
          categoryName: p.categoryName || 'Primera División',
          jerseyNumber: p.jerseyNumber,
          positionOrSpecialty: p.positionOrSpecialty,
          linkedUserId: p.linkedUserId,
          ownerUid: p.ownerUid,
        })),
    [persons]
  );

  const viewerAthleteIds = useMemo(() => {
    if (!user) return [];
    const matching = athletes.filter(
      (a) => a.linkedUserId === user.uid || a.ownerUid === user.uid || a.fullName === user.displayName
    );
    return Array.from(new Set([user.uid, ...matching.map((m) => m.id)]));
  }, [user, athletes]);

  const [workspace, setWorkspace] = useState<VideoLabWorkspaceState>(() =>
    loadVideoLabWorkspace(activeInstitution.id, activeInstitution.name)
  );

  useEffect(() => {
    let mounted = true;
    setWorkspace(loadVideoLabWorkspace(activeInstitution.id, activeInstitution.name));
    void loadVideoLabWorkspaceBackup(activeInstitution.id).then(backup => {
      if (mounted && backup) setWorkspace(prev => backup.updatedAtISO >= prev.updatedAtISO ? backup : prev);
    });
    return () => { mounted = false; };
  }, [activeInstitution.id, activeInstitution.name]);

  // Real-time remote Firestore sync when authenticated with verified account
  useEffect(() => {
    const unsub = subscribeVideoLabWorkspaceFirestore(activeInstitution.id, (remote) => {
      setWorkspace((prev) =>
        remote.updatedAtISO && remote.updatedAtISO > prev.updatedAtISO ? remote : prev
      );
    });
    return () => unsub();
  }, [activeInstitution.id]);

  const updateWorkspace = useCallback(
    (updater: (prev: VideoLabWorkspaceState) => VideoLabWorkspaceState) => {
      setWorkspace((prev) => {
        const next = {
          ...updater(prev),
          institutionId: activeInstitution.id,
          updatedAtISO: new Date().toISOString(),
        };
        void saveVideoLabWorkspace(next).then(saved => { if (!saved) notify('No se pudo guardar una copia local de VideoAnálisis.'); });
        void syncVideoLabWorkspaceToFirestore(next).catch(() => notify('No se pudo sincronizar VideoAnálisis con la nube. Tus cambios siguen en esta sesión.'));
        return next;
      });
    },
    [activeInstitution.id, notify]
  );

  // Player Tracking AI state
  const [trackingOverlayMode, setTrackingOverlayMode] = useState<TrackingOverlayMode>('view');
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
  const [pendingPickedBox, setPendingPickedBox] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
    isClick: boolean;
  } | null>(null);

  // Server quota fetch
  const [storageStatus, setStorageStatus] = useState<ServerStorageStatus>({
    institutionId: activeInstitution.id,
    usedBytes: 0,
    quotaBytes: 5 * 1024 ** 3,
    fileCount: 0,
    reachable: false,
  });

  const refreshStorage = useCallback(() => {
    void fetchServerVideoStorage(activeInstitution.id, effectiveRole, viewerAthleteIds[0]).then(
      setStorageStatus
    );
  }, [activeInstitution.id, effectiveRole, viewerAthleteIds]);

  useEffect(() => {
    refreshStorage();
  }, [refreshStorage]);

  // Visible content after RBAC filtering
  const visibleVideos = useMemo(
    () => workspace.videos.filter((v) => canViewerAccessVideo(v, permissions, viewerAthleteIds)),
    [workspace.videos, permissions, viewerAthleteIds]
  );

  const visibleClips = useMemo(
    () =>
      workspace.clips.filter((c) => {
        const parent = workspace.videos.find((v) => v.id === c.videoId);
        return canViewerAccessClip(c, parent, permissions, viewerAthleteIds);
      }),
    [workspace.clips, workspace.videos, permissions, viewerAthleteIds]
  );

  const visibleCompilations = useMemo(
    () => workspace.compilations.filter((comp) => canViewerAccessCompilation(comp, permissions, viewerAthleteIds)),
    [workspace.compilations, permissions, viewerAthleteIds]
  );

  const visiblePlaylists = useMemo(
    () => workspace.playlists.filter((pl) => canViewerAccessPlaylist(pl, permissions, viewerAthleteIds)),
    [workspace.playlists, permissions, viewerAthleteIds]
  );

  // Studio UI State
  const [activeSection, setActiveSection] = useState<VideoLabNavSection>(
    permissions.isAthleteRestrictedViewer ? 'playlists' : 'reproductor'
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [studioFullscreen, setStudioFullscreen] = useState(false);
  const [topDiscipline, setTopDiscipline] = useState<string>('Todas');
  const [topCategory, setTopCategory] = useState<string>('Todas');

  const [activeVideoId, setActiveVideoId] = useState<string>(
    () => visibleVideos[0]?.id || ''
  );

  const activeVideo = useMemo(
    () =>
      visibleVideos.find((v) => v.id === activeVideoId) ||
      visibleVideos[0],
    [visibleVideos, activeVideoId]
  );

  useEffect(() => {
    setPendingPickedBox(null);
    setSelectedTrackId(null);
    setTrackingOverlayMode('view');
  }, [activeVideo?.id]);

  // Handle cross-module handoffs from Partidos / Rivales / Personas / Trainings / Athlete Portal
  const [handoffAthleteId, setHandoffAthleteId] = useState<string | undefined>(undefined);
  const [handoffRivalName, setHandoffRivalName] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!moduleHandoff || moduleHandoff.targetModuleId !== 'videolab') return;
    if (moduleHandoff.videoId) setActiveVideoId(moduleHandoff.videoId);
    if (moduleHandoff.athleteId) setHandoffAthleteId(moduleHandoff.athleteId);
    if (moduleHandoff.rivalName) setHandoffRivalName(moduleHandoff.rivalName);
    if (moduleHandoff.section) {
      setActiveSection(moduleHandoff.section);
    } else if (moduleHandoff.athleteId) {
      setActiveSection('jugador');
    } else if (moduleHandoff.rivalName || moduleHandoff.rivalId) {
      setActiveSection('rival');
    } else if (moduleHandoff.clipId) {
      const targetClip = visibleClips.find((c) => c.id === moduleHandoff.clipId);
      if (targetClip) {
        setActiveVideoId(targetClip.videoId);
        setCurrentTimeSec(targetClip.startSec);
        setActiveSection('reproductor');
      }
    }
    clearModuleHandoff();
  }, [moduleHandoff, clearModuleHandoff, visibleClips]);

  // Player state
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopRange, setLoopRange] = useState({ startSec: 0, endSec: 15, enabled: false });
  const [resolvedLocalBlobUrl, setResolvedLocalBlobUrl] = useState<string | null>(null);
  const [mediaLoadState, setMediaLoadState] = useState<{ videoId: string; status: 'idle' | 'loading' | 'ready' | 'error'; message?: string }>({ videoId: '', status: 'idle' });
  const [mediaRetry, setMediaRetry] = useState(0);
  const playerMediaRefs = useRef<{ videoEl: HTMLVideoElement | null; simCanvasEl: HTMLCanvasElement | null }>({
    videoEl: null,
    simCanvasEl: null,
  });

  // Resolve IndexedDB or server streaming URL for active video
  useEffect(() => {
    let active = true;
    let createdBlobUrl: string | null = null;
    setResolvedLocalBlobUrl(null);

    if (activeVideo?.streamUrl) {
      setMediaLoadState({ videoId: activeVideo.id, status: 'ready' });
      return undefined;
    }
    if (!activeVideo?.storagePath && !activeVideo?.localMediaKey) {
      setMediaLoadState({ videoId: activeVideo?.id || '', status: 'idle' });
      return undefined;
    }
    setMediaLoadState({ videoId: activeVideo.id, status: 'loading' });
    if (activeVideo?.storagePath || activeVideo?.localMediaKey) {
      const load = activeVideo.storagePath
        ? cloudFileObjectUrl(activeVideo.storagePath)
        : getVideoBlobUrlLocal(activeVideo.localMediaKey!);
      void load.then((url) => {
        if (!active) {
          if (url) URL.revokeObjectURL(url);
          return;
        }
        if (!url) {
          setMediaLoadState({ videoId: activeVideo.id, status: 'error',
            message: activeVideo.localMediaKey
              ? 'Este video está guardado solo en el dispositivo donde se importó. Volvé a cargarlo aquí para reproducirlo.'
              : 'Supabase no devolvió el archivo. Reintentá abrirlo desde la biblioteca.' });
          return;
        }
        createdBlobUrl = url;
        setResolvedLocalBlobUrl(url);
        setMediaLoadState({ videoId: activeVideo.id, status: 'ready' });
      }).catch((error: unknown) => {
        if (active) setMediaLoadState({ videoId: activeVideo.id, status: 'error',
          message: error instanceof Error ? error.message : 'No se pudo recuperar el archivo de video.' });
      });
    }
    return () => {
      active = false;
      if (createdBlobUrl) URL.revokeObjectURL(createdBlobUrl);
    };
  }, [activeVideo?.id, activeVideo?.streamUrl, activeVideo?.localMediaKey, activeVideo?.storagePath, mediaRetry]);

  const effectiveVideoUrl = useMemo(() => {
    if (!activeVideo) return null;
    if (activeVideo.streamUrl) {
      if (activeVideo.streamUrl.startsWith('/api/videolab/files/')) {
        const qs = new URLSearchParams({ role: effectiveRole });
        if (viewerAthleteIds[0]) qs.set('athleteId', viewerAthleteIds[0]);
        return `${activeVideo.streamUrl}?${qs.toString()}`;
      }
      return activeVideo.streamUrl;
    }
    if (activeVideo.serverFileId) {
      const qs = new URLSearchParams({ role: effectiveRole });
      if (viewerAthleteIds[0]) qs.set('athleteId', viewerAthleteIds[0]);
      return `/api/videolab/files/${encodeURIComponent(activeVideo.institutionId)}/${encodeURIComponent(activeVideo.serverFileId)}?${qs.toString()}`;
    }
    return resolvedLocalBlobUrl;
  }, [activeVideo, effectiveRole, viewerAthleteIds, resolvedLocalBlobUrl]);

  // Telestration editor state + Undo/Redo history stacks
  const [telTool, setTelTool] = useState<TelestrationToolPro>('select');
  const [telColor, setTelColor] = useState('#C83246');
  const [telStrokeWidth, setTelStrokeWidth] = useState(3.5);
  const [telOpacity, setTelOpacity] = useState(0.95);
  const [telUndoStack, setTelUndoStack] = useState<VideoLabTelestrationStroke[][]>([]);
  const [telRedoStack, setTelRedoStack] = useState<VideoLabTelestrationStroke[][]>([]);

  const pushTelUndo = (snapshot: VideoLabTelestrationStroke[]) => {
    setTelUndoStack((prev) => [...prev.slice(-24), snapshot]);
    setTelRedoStack([]);
  };

  // Captured frames store for Reports & AI
  const [capturedFrames, setCapturedFrames] = useState<VideoLabReportFrame[]>([]);

  // Presentation modal state
  const [presentationState, setPresentationState] = useState<{
    open: boolean;
    playlist: VideoLabPlaylist | null;
    clips: VideoLabEventClip[];
  }>({ open: false, playlist: null, clips: [] });

  const filteredTopVideos = useMemo(
    () =>
      visibleVideos.filter(
        (v) =>
          (topDiscipline === 'Todas' || v.discipline === topDiscipline) &&
          (topCategory === 'Todas' || v.categoryName === topCategory) &&
          !v.archived
      ),
    [visibleVideos, topDiscipline, topCategory]
  );

  const visibleNavItems = useMemo(
    () => NAV_ITEMS.filter((item) => !item.staffOnly || permissions.isStaffAnalyst),
    [permissions.isStaffAnalyst]
  );

  const navGroups = useMemo(() => {
    const groups: string[] = [];
    visibleNavItems.forEach((item) => {
      if (!groups.includes(item.group)) groups.push(item.group);
    });
    return groups;
  }, [visibleNavItems]);

  const jumpToClip = useCallback(
    (clip: VideoLabEventClip) => {
      if (clip.videoId !== activeVideoId) setActiveVideoId(clip.videoId);
      setCurrentTimeSec(clip.startSec);
      setLoopRange({ startSec: clip.startSec, endSec: clip.endSec, enabled: false });
      setIsPlaying(true);
      if (
        activeSection !== 'reproductor' &&
        activeSection !== 'clips' &&
        activeSection !== 'pizarra' &&
        activeSection !== 'etiquetado'
      ) {
        setActiveSection('reproductor');
      }
    },
    [activeVideoId, activeSection]
  );

  const captureCurrentBase64Jpeg = useCallback((): string | null => {
    const { videoEl } = playerMediaRefs.current;
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = videoEl?.videoWidth && videoEl.videoHeight ? Math.round(640 * videoEl.videoHeight / videoEl.videoWidth) : 360;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    try {
      if (videoEl && videoEl.readyState >= 2) {
        ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/jpeg', 0.65);
      }
    } catch {
      return null;
    }
    return null;
  }, []);

  const showPrimaryPlayer =
    activeSection === 'reproductor' ||
    activeSection === 'ia_vision' ||
    activeSection === 'clips' ||
    activeSection === 'pizarra' ||
    activeSection === 'player_tracking' ||
    activeSection === 'colectivo' ||
    activeSection === 'etiquetado';

  // Adapter for VideoLabPresentationModal (backward compatible)
  const legacyPresentationProject: LegacyProject | null = useMemo(() => {
    if (!activeVideo) return null;
    return {
      id: activeVideo.id,
      institutionId: activeVideo.institutionId,
      title: activeVideo.title,
      competition: activeVideo.competition,
      matchday: activeVideo.season,
      categoryName: activeVideo.categoryName,
      opponent: activeVideo.opponent,
      scoreline: activeVideo.scoreline,
      dateISO: activeVideo.dateISO,
      analystName: activeVideo.analystName,
      sourceType:
        activeVideo.youtubeId
          ? 'youtube'
          : effectiveVideoUrl
          ? 'direct_url'
          : 'tactical_sim',
      sourceUrl: effectiveVideoUrl || undefined,
      sourceLabel: activeVideo.title,
      durationSec: activeVideo.durationSec,
      notes: activeVideo.description,
      updatedAtISO: activeVideo.updatedAtISO,
      tagPresets: [],
      clips: [],
      telestrations: workspace.telestrations
        .filter((t) => t.videoId === activeVideo.id)
        .map((t) => ({
          id: t.id,
          timeSec: t.startSec,
          durationSec: Math.max(1, t.endSec - t.startSec),
          tool:
            t.tool === 'pressure_zone'
              ? 'spotlight'
              : t.tool === 'trajectory' || t.tool === 'curve'
              ? 'dashed'
              : t.tool === 'color_zone'
              ? 'rect'
              : t.tool === 'player_icon' || t.tool === 'number'
              ? 'player_pin'
              : t.tool === 'text' || t.tool === 'marker'
              ? 'text'
              : t.tool === 'circle'
              ? 'circle'
              : 'arrow',
          color: t.color,
          strokeWidth: t.strokeWidth,
          points: t.points,
          text: t.text || t.numberLabel,
          clipId: t.clipId,
        })),
      playlists: [],
    };
  }, [activeVideo, effectiveVideoUrl, workspace.telestrations]);

  const toLegacyClips = (list: VideoLabEventClip[]): LegacyClip[] =>
    list.map((c) => ({
      id: c.id,
      startSec: c.startSec,
      endSec: c.endSec,
      tag: c.title || c.tag,
      phase: c.phase,
      teamSide: c.teamSide,
      rating: c.outcome === 'Neutral' ? 'A Mejorar' : c.outcome,
      players: c.players,
      note: c.description || c.comment,
      color: c.color,
      pitchPos: c.pitchPos,
      createdAtISO: c.createdAtISO,
    }));

  const toLegacyPlaylist = (pl: VideoLabPlaylist | null): LegacyPlaylist | null =>
    pl
      ? {
          id: pl.id,
          name: pl.name,
          description: pl.description,
          targetAudience: pl.targetAudience,
          clipIds: pl.clipIds,
        }
      : null;

  return (
    <div
      className={`${
        studioFullscreen ? 'fixed inset-0 z-50 overflow-y-auto p-3 sm:p-5' : 'rounded-2xl border border-white/[0.08]'
      } bg-[#090D14] text-slate-100 min-h-[780px] flex flex-col overflow-hidden`}
    >
      {/* TOP CONTEXT BAR */}
      <header className="px-4 py-3 border-b border-white/[0.08] bg-[#111722] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            className="lg:hidden p-2 rounded-xl border border-white/10 bg-[#0B0F17] text-slate-300 cursor-pointer"
            aria-label="Abrir menú VideoLab"
          >
            <Menu className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden lg:inline-flex p-2 rounded-xl border border-white/10 bg-[#0B0F17] text-slate-300 hover:text-white cursor-pointer"
            title={sidebarCollapsed ? 'Expandir menú' : 'Contraer menú'}
          >
            {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-[#C83246] text-[10px] font-bold tracking-wider uppercase text-white">
                VIDEOANÁLISIS PRO
              </span>
              <HelpInfoButton helpId="videolab" label="VideoAnálisis PRO & Tracking IA" size="xs" />
              <span className="text-xs font-semibold text-white truncate">{activeInstitution.name}</span>
              <span className="hidden sm:inline-block px-2 py-0.5 rounded border border-white/10 bg-[#0B0F17] text-[10px] font-mono text-slate-300">
                {effectiveRole}
              </span>
            </div>
          </div>
        </div>

        {/* Institution / Discipline / Category / Active Match Selectors */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={topDiscipline}
            onChange={(e) => setTopDiscipline(e.target.value)}
            aria-label="Disciplina"
            className="px-2.5 py-1.5 rounded-xl bg-[#0B0F17] border border-white/10 text-slate-200"
          >
            <option value="Todas">Disciplina: Todas</option>
            {disciplines.map((d) => (
              <option key={d.id} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={topCategory}
            onChange={(e) => setTopCategory(e.target.value)}
            aria-label="Categoría"
            className="px-2.5 py-1.5 rounded-xl bg-[#0B0F17] border border-white/10 text-slate-200"
          >
            <option value="Todas">Categoría: Todas</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={activeVideo?.id || ''}
            onChange={(e) => {
              const id = e.target.value;
              setActiveVideoId(id);
              updateWorkspace((prev) => ({
                ...prev,
                videos: prev.videos.map((v) =>
                  v.id === id ? { ...v, lastOpenedAtISO: new Date().toISOString() } : v
                ),
              }));
            }}
            aria-label="Partido o Sesión Activa"
            className="max-w-[230px] px-2.5 py-1.5 rounded-xl bg-[#0B0F17] border border-[#3B7DDD]/45 text-white font-medium truncate"
          >
            {(filteredTopVideos.length > 0 ? filteredTopVideos : visibleVideos).map((v) => (
              <option key={v.id} value={v.id}>
                {v.title} ({v.dateISO})
              </option>
            ))}
          </select>

          {permissions.canGenerateReportsAndExport && (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => exportWorkspaceJSON(workspace)}
                className="px-2.5 py-1.5 rounded-xl border border-white/10 bg-[#0B0F17] text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                title="Exportar proyecto completo JSON"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden md:inline">JSON</span>
              </button>
              <HelpInfoButton helpId="videolab.btn_json" label="Exportar proyecto VideoLab" size="xs" />
            </div>
          )}

          {permissions.canUploadVideos && (
            <label
              className="px-2.5 py-1.5 rounded-xl border border-white/10 bg-[#0B0F17] text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              title="Importar respaldo JSON VideoLab"
            >
              <Upload className="w-3.5 h-3.5" />
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    try {
                      const parsed = JSON.parse(String(reader.result || '')) as Partial<VideoLabWorkspaceState>;
                      if (!parsed || !Array.isArray(parsed.videos) || !Array.isArray(parsed.clips)) {
                        notify('Archivo JSON inválido para VideoLab PRO.');
                        return;
                      }
                      updateWorkspace((prev) => ({
                        ...prev,
                        videos: [...parsed.videos!, ...prev.videos],
                        clips: [...parsed.clips!, ...prev.clips],
                      }));
                      notify('Sesiones importadas a la biblioteca.');
                    } catch {
                      notify('No se pudo leer el archivo JSON.');
                    }
                  };
                  reader.readAsText(file);
                }}
              />
            </label>
          )}

          <button
            type="button"
            onClick={() => setStudioFullscreen((s) => !s)}
            className="p-2 rounded-xl border border-white/10 bg-[#0B0F17] text-slate-300 hover:text-white cursor-pointer"
            title="Modo Estudio Pantalla Completa"
          >
            {studioFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* BODY: COLLAPSIBLE SIDEBAR + WORKSPACE */}
      <div className="flex-1 flex min-h-0 relative">
        {/* Mobile Drawer Overlay */}
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-40 bg-black/65 lg:hidden"
          />
        )}

        <aside
          className={`${
            mobileMenuOpen ? 'fixed inset-y-0 left-0 z-50 w-64 flex' : 'hidden lg:flex'
          } flex-col border-r border-white/[0.08] bg-[#111722] transition-all shrink-0 ${
            sidebarCollapsed ? 'lg:w-16' : 'lg:w-60'
          }`}
        >
          {mobileMenuOpen && (
            <div className="p-3 border-b border-white/[0.08] flex items-center justify-between lg:hidden">
              <span className="text-xs font-bold uppercase tracking-wider text-white">Módulos VideoLab</span>
              <button type="button" onClick={() => setMobileMenuOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <nav className="flex-1 overflow-y-auto p-2.5 space-y-4">
            {navGroups.map((groupName) => (
              <div key={groupName} className="space-y-1">
                {!sidebarCollapsed && (
                  <p className="px-2.5 text-[10px] font-mono uppercase tracking-wider text-slate-500">
                    {groupName}
                  </p>
                )}
                {visibleNavItems
                  .filter((item) => item.group === groupName)
                  .map((item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.id;
                    return (
                      <div key={item.id} className="flex items-center gap-1">
                        <button
                          type="button"
                          title={item.label}
                          onClick={() => {
                            setActiveSection(item.id);
                            setMobileMenuOpen(false);
                          }}
                          className={`flex-1 min-w-0 px-2.5 py-2 rounded-xl text-xs flex items-center gap-2.5 transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#182132] text-white font-semibold border border-[#3B7DDD]/45'
                              : 'text-slate-400 hover:text-white hover:bg-white/[0.03]'
                          } ${sidebarCollapsed ? 'justify-center' : ''}`}
                        >
                          <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#C83246]' : ''}`} />
                          {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                        </button>
                        {!sidebarCollapsed && (
                          <HelpInfoButton helpId={`videolab.sec_${item.id}`} label={item.label} size="xs" />
                        )}
                      </div>
                    );
                  })}
              </div>
            ))}
          </nav>
        </aside>

        {/* MAIN ANALYSIS STAGE */}
        <main className="flex-1 min-w-0 p-3 sm:p-5 space-y-4 overflow-y-auto">
          {!activeVideo && activeSection !== 'biblioteca' ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-10 text-center space-y-3">
              <Film className="w-10 h-10 text-slate-500 mx-auto" />
              <p className="text-sm font-bold text-white">No tienes videos autorizados disponibles en este momento</p>
              {permissions.canUploadVideos && (
                <button
                  type="button"
                  onClick={() => setActiveSection('biblioteca')}
                  className="px-4 py-2 rounded-xl bg-[#C83246] text-white text-xs font-semibold cursor-pointer"
                >
                  Ir a Biblioteca Multimedia
                </button>
              )}
            </div>
          ) : (
            <>
              {/* PRIMARY VIDEO PLAYER (Docked across Player, Clips, Telestrator, Event Tagging) */}
              {showPrimaryPlayer && activeVideo && (
                <div className={activeSection === 'reproductor' ? 'grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_260px]' : ''}>
                <VideoLabProPlayer
                  video={activeVideo}
                  resolvedVideoUrl={effectiveVideoUrl}
                  mediaLoadStatus={mediaLoadState.videoId === activeVideo.id ? mediaLoadState.status : 'loading'}
                  mediaLoadError={mediaLoadState.videoId === activeVideo.id ? mediaLoadState.message : undefined}
                  onRetryMedia={() => setMediaRetry(value => value + 1)}
                  onOpenLibrary={() => setActiveSection('biblioteca')}
                  bookmarks={workspace.bookmarks.filter((b) => b.videoId === activeVideo.id)}
                  shortcuts={workspace.shortcuts}
                  jumpSeconds={workspace.jumpSeconds}
                  currentTimeSec={currentTimeSec}
                  isPlaying={isPlaying}
                  loopRange={loopRange}
                  onTimeChange={setCurrentTimeSec}
                  onPlayingChange={setIsPlaying}
                  onLoopRangeChange={setLoopRange}
                  onJumpSecondsChange={(sec) => updateWorkspace((prev) => ({ ...prev, jumpSeconds: sec }))}
                  onDurationChange={duration => {
                    if (Math.abs((activeVideo.durationSec || 0) - duration) > 0.25) updateWorkspace(prev => ({ ...prev,
                      videos: prev.videos.map(v => v.id === activeVideo.id ? { ...v, durationSec: duration } : v) }));
                  }}
                  onCaptureError={notify}
                  onAspectRatioChange={(ratio) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      videos: prev.videos.map((v) => (v.id === activeVideo.id ? { ...v, aspectRatio: ratio } : v)),
                    }))
                  }
                  onAddBookmark={(timeSec, label, kind) => {
                    const bm: VideoLabBookmark = {
                      id: `bm_${Date.now()}`,
                      videoId: activeVideo.id,
                      timeSec,
                      label,
                      kind,
                      color: kind === 'goal' ? '#2E8B6D' : '#3B7DDD',
                    };
                    updateWorkspace((prev) => ({ ...prev, bookmarks: [...prev.bookmarks, bm] }));
                    notify(`Marcador "${label}" fijado en ${formatTimecode(timeSec)}.`);
                  }}
                  onUpdateShortcuts={(next) => updateWorkspace((prev) => ({ ...prev, shortcuts: next }))}
                  onUpdateSubtitles={(next) => updateWorkspace((prev) => ({
                    ...prev,
                    videos: prev.videos.map((v) => v.id === activeVideo.id ? { ...v, subtitles: next } : v),
                  }))}
                  onCaptureFrame={(dataUrl, tSec) => {
                    const frame: VideoLabReportFrame = {
                      id: `fr_${Date.now()}`,
                      videoId: activeVideo.id,
                      title: `${activeVideo.title} · ${formatTimecode(tSec)}`,
                      timeLabel: formatTimecode(tSec, true),
                      dataUrl,
                      note: '',
                    };
                    setCapturedFrames((prev) => [frame, ...prev.slice(0, 11)]);
                    const a = document.createElement('a');
                    a.href = dataUrl;
                    a.download = `VideoLab_${formatTimecode(tSec).replace(':', '-')}.png`;
                    a.click();
                    notify('Fotograma PNG descargado y guardado para informes.');
                  }}
                  onVideoElementReady={(videoEl, simCanvasEl) => {
                    playerMediaRefs.current = { videoEl, simCanvasEl };
                  }}
                  overlayNode={
                    <>
                      <PlayerTrackingOverlay
                        videoId={activeVideo.id}
                        currentTimeSec={currentTimeSec}
                        tracks={workspace.playerTracks || []}
                        links={workspace.tacticalLinks || []}
                        calibration={(workspace.fieldCalibrations || []).find((c) => c.videoId === activeVideo.id)}
                        interactiveMode={activeSection === 'player_tracking' ? trackingOverlayMode : 'view'}
                        selectedTrackId={selectedTrackId}
                        pendingPickedBox={activeSection === 'player_tracking' ? pendingPickedBox : null}
                        onSelectTrackId={setSelectedTrackId}
                        onPickPlayerBox={(box) => {
                          setPendingPickedBox(box);
                          setTrackingOverlayMode('view');
                        }}
                        onPickCalibrationLine={(p1, p2) => {
                          const existing = (workspace.fieldCalibrations || []).find((c) => c.videoId === activeVideo.id);
                          const cal: FieldCalibration = {
                            id: existing?.id || `cal_${Date.now()}`,
                            videoId: activeVideo.id,
                            p1,
                            p2,
                            knownMeters: existing?.knownMeters || 9.15,
                            speedUnit: existing?.speedUnit || 'km/h',
                            createdAtISO: new Date().toISOString(),
                          };
                          updateWorkspace((prev) => ({
                            ...prev,
                            fieldCalibrations: [
                              cal,
                              ...(prev.fieldCalibrations || []).filter((c) => c.videoId !== activeVideo.id),
                            ],
                          }));
                          setTrackingOverlayMode('view');
                          notify(`Campo calibrado con referencia de ${cal.knownMeters} m.`);
                        }}
                        onCorrectTrackAnchor={(trackId, x, y) => {
                          let refreshedSig: number[] | undefined;
                          const { videoEl, simCanvasEl } = playerMediaRefs.current;
                          const src = videoEl && videoEl.readyState >= 2 ? videoEl : simCanvasEl;
                          const existingTrack = (workspace.playerTracks || []).find((t) => t.id === trackId);
                          const baseW = existingTrack?.keyframes[existingTrack.keyframes.length - 1]?.w || 4.6;
                          const baseH = existingTrack?.keyframes[existingTrack.keyframes.length - 1]?.h || 12.0;
                          if (src) {
                            const cv = document.createElement('canvas');
                            const img = captureAnalysisFrame(src, cv);
                            if (img) {
                              refreshedSig = extractBoxSignature(img, x, y, baseW, baseH);
                            }
                          }
                          updateWorkspace((prev) => ({
                            ...prev,
                            playerTracks: (prev.playerTracks || []).map((t) => {
                              if (t.id !== trackId) return t;
                              const base = t.keyframes[t.keyframes.length - 1];
                              const anchor = {
                                timeSec: Number(currentTimeSec.toFixed(2)),
                                x,
                                y,
                                w: base?.w || 4.6,
                                h: base?.h || 12.0,
                                confidence: 1,
                                source: 'manual_anchor' as const,
                              };
                              const filtered = t.keyframes.filter((k) => Math.abs(k.timeSec - currentTimeSec) > 0.12);
                              return {
                                ...t,
                                status: 'paused',
                                lostAtTimeSec: undefined,
                                lastError: undefined,
                                signatureHsv: refreshedSig || t.signatureHsv,
                                keyframes: [...filtered, anchor].sort((a, b) => a.timeSec - b.timeSec),
                                updatedAtISO: new Date().toISOString(),
                              };
                            }),
                          }));
                        }}
                        onJumpToLostTrack={(track) => {
                          setActiveSection('player_tracking');
                          setSelectedTrackId(track.id);
                          if (track.lostAtTimeSec !== undefined) setCurrentTimeSec(track.lostAtTimeSec);
                          setTrackingOverlayMode('correct_anchor');
                        }}
                      />
                      <VideoLabTelestratorOverlay
                        videoId={activeVideo.id}
                        currentTimeSec={currentTimeSec}
                        activeTool={activeSection === 'pizarra' ? telTool : 'select'}
                        color={telColor}
                        strokeWidth={telStrokeWidth}
                        opacity={telOpacity}
                        strokes={workspace.telestrations}
                        interactive={permissions.canTelestrate && activeSection === 'pizarra'}
                        onAddStroke={(stroke) => {
                          pushTelUndo(workspace.telestrations);
                          const created: VideoLabTelestrationStroke = {
                            ...stroke,
                            id: `tel_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                            createdAtISO: new Date().toISOString(),
                          };
                          updateWorkspace((prev) => ({
                            ...prev,
                            telestrations: [...prev.telestrations, created],
                          }));
                        }}
                        onDeleteStroke={(strokeId) => {
                          pushTelUndo(workspace.telestrations);
                          updateWorkspace((prev) => ({
                            ...prev,
                            telestrations: prev.telestrations.filter((s) => s.id !== strokeId),
                          }));
                        }}
                      />
                    </>
                  }
                />
                {activeSection === 'reproductor' && <VideoLabEventRail clips={visibleClips.filter(c => c.videoId === activeVideo.id)} time={currentTimeSec}
                  onSeek={time => { setIsPlaying(false); setCurrentTimeSec(time); }} />}
                </div>
              )}

              {activeSection === 'reproductor' && activeVideo && (
                <VideoLabAnalysisDesk key={activeVideo.id} video={activeVideo} time={currentTimeSec}
                  clips={visibleClips} categories={workspace.tagCategories} suggestions={workspace.reviewSuggestions || []}
                  athletes={athletes} canEdit={permissions.canTagEvents} tools={visibleNavItems.map(n => n.id)}
                  onSeek={time => { setIsPlaying(false); setCurrentTimeSec(time); }}
                  onOpenTool={tool => { setIsPlaying(false); setActiveSection(tool); }}
                  onSaveProject={patch => updateWorkspace(prev => ({ ...prev, videos: prev.videos.map(v => v.id === activeVideo.id ? { ...v, ...patch, updatedAtISO: new Date().toISOString() } : v) }))}
                  onCreateReport={ids => {
                    const chosen = visibleClips.filter(c => c.videoId === activeVideo.id && ids.includes(c.id));
                    if (!chosen.length) return;
                    const counts = new Map<string, number>();
                    chosen.forEach(c => counts.set(c.tag, (counts.get(c.tag) || 0) + 1));
                    const summary = `Eventos registrados: ${chosen.length}\n${Array.from(counts, ([tag, n]) => `${tag}: ${n}`).join('\n')}`;
                    const tactical = workspace.tacticalAnalyses.find(t => t.videoId === activeVideo.id);
                    const rep: VideoLabReport = { id: `rep_${crypto.randomUUID()}`, kind: 'partido', title: `Informe de eventos · ${activeVideo.title}`,
                      subtitle: [activeVideo.teamName, activeVideo.opponent, activeVideo.dateISO].filter(Boolean).join(' · '), videoId: activeVideo.id,
                      summary, conclusions: '', includedClipIds: chosen.map(c => c.id), capturedFrames: capturedFrames.filter(f => f.videoId === activeVideo.id).slice(0,4),
                      sections: tactical ? { attack: [tactical.buildupPattern, tactical.widthAndDepth].filter(Boolean).join('\n'),
                        defense: [tactical.defensiveOrganization, tactical.pressingModel].filter(Boolean).join('\n'),
                        transitions: [tactical.offensiveTransition, tactical.defensiveTransition].filter(Boolean).join('\n') } : undefined,
                      createdBy: user?.displayName || 'Analista', createdAtISO: new Date().toISOString() };
                    updateWorkspace(prev => ({ ...prev, reports: [rep, ...prev.reports] }));
                    setActiveSection('informes'); notify('Informe creado a partir de los eventos seleccionados.');
                  }}
                  onUpdateClip={(id, patch) => updateWorkspace(prev => ({ ...prev, clips: prev.clips.map(c => c.id === id ? { ...c, ...patch } : c) }))}
                  onDismissSuggestion={id => updateWorkspace(prev => ({ ...prev, reviewSuggestions: (prev.reviewSuggestions || []).map(s => s.id === id ? { ...s, status: 'dismissed', reviewedAtISO: new Date().toISOString() } : s) }))}
                  onSaveEvent={(input: DeskEventInput) => {
                    const category = workspace.tagCategories.find(c => c.id === input.categoryId);
                    if (!category) return;
                    const selected = athletes.filter(a => input.playerIds.includes(a.id));
                    const now = new Date().toISOString();
                    const clip: VideoLabEventClip = {
                      id: `vc_${crypto.randomUUID()}`, videoId: activeVideo.id, startSec: input.startSec, endSec: input.endSec,
                      timestampSec: input.timeSec, title: `${category.label}${selected[0] ? ` · ${selected[0].fullName}` : ''}`,
                      tagCategoryId: category.id, tag: category.label, subcategory: category.subcategory, phase: category.phase,
                      teamSide: input.teamSide, outcome: input.outcome, period: input.period, playerIds: selected.map(a => a.id),
                      players: selected.map(a => a.jerseyNumber ? `#${a.jerseyNumber} ${a.fullName}` : a.fullName),
                      description: input.description, comment: input.comment, tags: [category.label, input.period], color: category.color,
                      createdBy: user?.displayName || 'Analista', createdAtISO: now, reviewedAtISO: now,
                      origin: input.suggestionId ? 'ai_reviewed' : 'analyst',
                    };
                    updateWorkspace(prev => ({ ...prev, clips: [...prev.clips, clip],
                      reviewSuggestions: (prev.reviewSuggestions || []).map(s => s.id === input.suggestionId ? { ...s, status: 'accepted', reviewedAtISO: now, clipId: clip.id } : s) }));
                    notify('Evento confirmado y guardado en la línea de tiempo.');
                  }} />
              )}

              {/* Quick Studio Switcher below player when inspecting player mode */}
              {activeSection === 'reproductor' && activeVideo && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  {permissions.canEditClipsAndCompilations && (
                    <button
                      type="button"
                      onClick={() => setActiveSection('clips')}
                      className="p-3.5 rounded-2xl border border-white/[0.08] bg-[#111722] hover:border-[#3B7DDD]/50 text-left space-y-1 cursor-pointer"
                    >
                      <span className="font-bold text-white flex items-center gap-1.5">
                        <Scissors className="w-4 h-4 text-[#C83246]" /> Editor de Clips & Timeline
                      </span>
                      <span className="block text-[11px] text-slate-400">
                        {visibleClips.filter((c) => c.videoId === activeVideo.id).length} fragmentos · Unir & Exportar WebM
                      </span>
                    </button>
                  )}
                  {permissions.canTelestrate && (
                    <button
                      type="button"
                      onClick={() => setActiveSection('pizarra')}
                      className="p-3.5 rounded-2xl border border-white/[0.08] bg-[#111722] hover:border-[#3B7DDD]/50 text-left space-y-1 cursor-pointer"
                    >
                      <span className="font-bold text-white flex items-center gap-1.5">
                        <Pencil className="w-4 h-4 text-[#3B7DDD]" /> Pizarra Táctica Video
                      </span>
                      <span className="block text-[11px] text-slate-400">
                        16 herramientas animadas directamente sobre este video
                      </span>
                    </button>
                  )}
                  {permissions.canTagEvents && (
                    <button
                      type="button"
                      onClick={() => setActiveSection('etiquetado')}
                      className="p-3.5 rounded-2xl border border-white/[0.08] bg-[#111722] hover:border-[#3B7DDD]/50 text-left space-y-1 cursor-pointer"
                    >
                      <span className="font-bold text-white flex items-center gap-1.5">
                        <Tag className="w-4 h-4 text-emerald-400" /> Etiquetado (21+ Acciones)
                      </span>
                      <span className="block text-[11px] text-slate-400">
                        Registra goles, presión, recuperaciones, duelos y ubicación
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setPresentationState({
                        open: true,
                        playlist: null,
                        clips: visibleClips.filter((c) => c.videoId === activeVideo.id),
                      })
                    }
                    className="p-3.5 rounded-2xl border border-white/[0.08] bg-[#111722] hover:border-[#C83246]/50 text-left space-y-1 cursor-pointer"
                  >
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <Activity className="w-4 h-4 text-amber-400" /> Presentación Vestuario
                    </span>
                    <span className="block text-[11px] text-slate-400">
                      Proyección limpia con puntero láser y notas de entrenador
                    </span>
                  </button>
                </div>
              )}

              {/* MODULE: BIBLIOTECA MULTIMEDIA */}
              {activeSection === 'biblioteca' && (
                <VideoLabLibraryView
                  institutionId={activeInstitution.id}
                  institutionName={activeInstitution.name}
                  actorUid={user?.uid || 'anon'}
                  actorName={user?.displayName || 'Analista'}
                  actorRole={effectiveRole}
                  permissions={permissions}
                  videos={visibleVideos}
                  folders={workspace.folders}
                  disciplines={disciplines.map((d) => d.name)}
                  categories={categories.map((c) => ({ id: c.id, name: c.name }))}
                  athletes={athletes.map((a) => ({ id: a.id, fullName: a.fullName, categoryName: a.categoryName }))}
                  activeVideoId={activeVideo?.id || ''}
                  storageStatus={storageStatus}
                  onSelectVideo={(vidId, openPlayer) => {
                    if (vidId !== activeVideoId) { setCurrentTimeSec(0); setIsPlaying(false); setLoopRange({ startSec: 0, endSec: 15, enabled: false }); }
                    setActiveVideoId(vidId);
                    updateWorkspace((prev) => ({
                      ...prev,
                      videos: prev.videos.map((v) =>
                        v.id === vidId ? { ...v, lastOpenedAtISO: new Date().toISOString() } : v
                      ),
                    }));
                    if (openPlayer) setActiveSection('reproductor');
                  }}
                  onAddVideo={(video) => {
                    setCurrentTimeSec(0); setIsPlaying(false); setLoopRange({ startSec: 0, endSec: 15, enabled: false });
                    updateWorkspace((prev) => ({ ...prev, videos: [video, ...prev.videos] }));
                    setActiveVideoId(video.id);
                    setActiveSection('reproductor');
                  }}
                  onUpdateVideo={(vidId, patch) => {
                    const target = workspace.videos.find((v) => v.id === vidId);
                    if (target?.serverFileId && (patch.visibility || patch.allowedAthleteIds)) {
                      void updateServerVideoVisibility(
                        activeInstitution.id,
                        target.serverFileId,
                        effectiveRole,
                        patch.visibility || target.visibility,
                        patch.allowedAthleteIds || target.allowedAthleteIds
                      );
                    }
                    updateWorkspace((prev) => ({
                      ...prev,
                      videos: prev.videos.map((v) =>
                        v.id === vidId ? { ...v, ...patch, updatedAtISO: new Date().toISOString() } : v
                      ),
                    }));
                  }}
                  onDuplicateVideo={(vidId) => {
                    const src = workspace.videos.find((v) => v.id === vidId);
                    if (!src) return;
                    const now = new Date().toISOString();
                    const copy: VideoLabVideoAsset = {
                      ...src,
                      id: `vl_vid_${Date.now()}`,
                      title: `${src.title} (Copia)`,
                      createdAtISO: now,
                      updatedAtISO: now,
                    };
                    updateWorkspace((prev) => ({ ...prev, videos: [copy, ...prev.videos] }));
                    notify('Video duplicado en la biblioteca.');
                  }}
                  onDeleteVideo={async (video) => {
                    if (video.storagePath && !workspace.videos.some((v) => v.id !== video.id && v.storagePath === video.storagePath)) {
                      try { await deleteCloudFile(video.storagePath); }
                      catch { notify('No se pudo eliminar el archivo de la nube.'); return; }
                    }
                    if (video.serverFileId) {
                      void deleteServerVideoFile(activeInstitution.id, video.serverFileId, effectiveRole).then(
                        refreshStorage
                      );
                    }
                    if (video.localMediaKey && !workspace.videos.some((v) => v.id !== video.id && v.localMediaKey === video.localMediaKey)) {
                      void deleteVideoBlobLocal(video.localMediaKey);
                    }
                    updateWorkspace((prev) => ({
                      ...prev,
                      videos: prev.videos.filter((v) => v.id !== video.id),
                      clips: prev.clips.filter((c) => c.videoId !== video.id),
                      telestrations: prev.telestrations.filter((t) => t.videoId !== video.id),
                      bookmarks: prev.bookmarks.filter((b) => b.videoId !== video.id),
                    }));
                    notify(`Video "${video.title}" eliminado.`);
                  }}
                  onCreateFolder={(name, color) => {
                    updateWorkspace((prev) => ({
                      ...prev,
                      folders: [
                        ...prev.folders,
                        { id: `fld_${Date.now()}`, name, color, createdAtISO: new Date().toISOString() },
                      ],
                    }));
                  }}
                  onDeleteFolder={(folderId) => {
                    updateWorkspace((prev) => ({
                      ...prev,
                      folders: prev.folders.filter((f) => f.id !== folderId),
                      videos: prev.videos.map((v) => (v.folderId === folderId ? { ...v, folderId: undefined } : v)),
                    }));
                  }}
                  onRefreshStorage={refreshStorage}
                  onNotify={notify}
                />
              )}

              {/* MODULE: EDICIÓN DE CLIPS */}
              {activeSection === 'clips' && activeVideo && (
                <VideoLabClipTimeline
                  video={activeVideo}
                  videos={visibleVideos}
                  resolvedVideoUrl={effectiveVideoUrl}
                  currentTimeSec={currentTimeSec}
                  clips={visibleClips}
                  telestrations={workspace.telestrations}
                  compilations={visibleCompilations}
                  canEdit={permissions.canEditClipsAndCompilations}
                  canShare={permissions.canShareContent}
                  onSeek={(sec, endSec) => {
                    setCurrentTimeSec(sec);
                    if (endSec !== undefined) {
                      setLoopRange({ startSec: sec, endSec, enabled: true });
                      setIsPlaying(true);
                    }
                  }}
                  onCreateClipFromRange={(startSec, endSec, title, tags) => {
                    const clip: VideoLabEventClip = {
                      id: `vc_${Date.now()}`,
                      videoId: activeVideo.id,
                      startSec,
                      endSec,
                      timestampSec: startSec,
                      title,
                      tagCategoryId: 'tag_clip',
                      tag: 'Clip Recortado',
                      phase: 'Organización Ofensiva',
                      teamSide: 'Propio',
                      outcome: 'Positivo',
                      period: '1T',
                      players: [],
                      playerIds: [],
                      description: '',
                      comment: '',
                      tags,
                      color: '#3B7DDD',
                      sharedWithAthletes: false,
                      createdBy: user?.displayName || 'Analista',
                      createdAtISO: new Date().toISOString(),
                    };
                    updateWorkspace((prev) => ({ ...prev, clips: [...prev.clips, clip] }));
                    notify(`Clip "${title}" creado.`);
                  }}
                  onUpdateClip={(clipId, patch) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      clips: prev.clips.map((c) => (c.id === clipId ? { ...c, ...patch } : c)),
                    }))
                  }
                  onDuplicateClip={(clipId) => {
                    const src = workspace.clips.find((c) => c.id === clipId);
                    if (!src) return;
                    const copy: VideoLabEventClip = {
                      ...src,
                      id: `vc_${Date.now()}`,
                      title: `${src.title || src.tag} (Copia)`,
                      createdAtISO: new Date().toISOString(),
                    };
                    updateWorkspace((prev) => ({ ...prev, clips: [...prev.clips, copy] }));
                    notify('Clip duplicado.');
                  }}
                  onReorderClip={(clipId, dir) => {
                    updateWorkspace((prev) => {
                      const arr = [...prev.clips];
                      const idx = arr.findIndex((c) => c.id === clipId);
                      if (idx < 0) return prev;
                      const target = idx + dir;
                      if (target < 0 || target >= arr.length) return prev;
                      [arr[idx], arr[target]] = [arr[target], arr[idx]];
                      return { ...prev, clips: arr };
                    });
                  }}
                  onDeleteClip={(clipId) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      clips: prev.clips.filter((c) => c.id !== clipId),
                    }))
                  }
                  onCreateCompilation={(comp) => {
                    const now = new Date().toISOString();
                    const created: VideoLabCompilation = {
                      ...comp,
                      id: `comp_${Date.now()}`,
                      createdAtISO: now,
                      updatedAtISO: now,
                    };
                    updateWorkspace((prev) => ({
                      ...prev,
                      compilations: [created, ...prev.compilations],
                    }));
                    notify(`Compilación "${created.title}" creada.`);
                  }}
                  onDeleteCompilation={(compId) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      compilations: prev.compilations.filter((c) => c.id !== compId),
                    }))
                  }
                  onShareClipToNotebook={(clip) => {
                    void createModuleItem({
                      moduleId: 'cuaderno_dt',
                      areaId: 'rendimiento',
                      title: `VideoLab: ${clip.title || clip.tag} (${formatTimecode(clip.startSec)})`,
                      subtitle: `${activeVideo.title} · ${clip.description || clip.comment}`,
                      category: clip.phase,
                      status: 'En evaluación',
                      metricValue: `${Math.round(clip.endSec - clip.startSec)}s`,
                    });
                    notify('Clip enviado al Cuaderno del DT.');
                  }}
                  onShareCompilationQR={(comp) =>
                    openSmartQR({
                      code: `SP-VL-COMP-${comp.id.slice(-6).toUpperCase()}`,
                      type: 'public_card',
                      institutionId: activeInstitution.id,
                      targetId: comp.id,
                      title: comp.title,
                      subtitle: `${comp.clipIds.length} clips compilados en VideoLab PRO`,
                      metadata: { Video: activeVideo.title, Visibilidad: comp.visibility },
                    })
                  }
                  onNotify={notify}
                />
              )}

              {/* MODULE: PIZARRA TÁCTICA SOBRE VIDEO */}
              {activeSection === 'pizarra' && activeVideo && (
                <VideoLabTelestratorToolbar
                  videoId={activeVideo.id}
                  currentTimeSec={currentTimeSec}
                  activeTool={telTool}
                  color={telColor}
                  strokeWidth={telStrokeWidth}
                  opacity={telOpacity}
                  strokes={workspace.telestrations}
                  sequences={workspace.telestrationSequences}
                  canUndo={telUndoStack.length > 0}
                  canRedo={telRedoStack.length > 0}
                  onSelectTool={setTelTool}
                  onChangeColor={setTelColor}
                  onChangeStrokeWidth={setTelStrokeWidth}
                  onChangeOpacity={setTelOpacity}
                  onUndo={() => {
                    if (telUndoStack.length === 0) return;
                    const previous = telUndoStack[telUndoStack.length - 1];
                    setTelRedoStack((r) => [...r, workspace.telestrations]);
                    setTelUndoStack((u) => u.slice(0, -1));
                    updateWorkspace((prev) => ({ ...prev, telestrations: previous }));
                  }}
                  onRedo={() => {
                    if (telRedoStack.length === 0) return;
                    const next = telRedoStack[telRedoStack.length - 1];
                    setTelUndoStack((u) => [...u, workspace.telestrations]);
                    setTelRedoStack((r) => r.slice(0, -1));
                    updateWorkspace((prev) => ({ ...prev, telestrations: next }));
                  }}
                  onUpdateStroke={(strokeId, patch) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      telestrations: prev.telestrations.map((s) => (s.id === strokeId ? { ...s, ...patch } : s)),
                    }))
                  }
                  onDeleteStroke={(strokeId) => {
                    pushTelUndo(workspace.telestrations);
                    updateWorkspace((prev) => ({
                      ...prev,
                      telestrations: prev.telestrations.filter((s) => s.id !== strokeId),
                    }));
                  }}
                  onClearVideoStrokes={() => {
                    pushTelUndo(workspace.telestrations);
                    updateWorkspace((prev) => ({
                      ...prev,
                      telestrations: prev.telestrations.filter((s) => s.videoId !== activeVideo.id),
                    }));
                  }}
                  onSaveSequence={(name, strokesToSave) => {
                    const minStart = Math.min(...strokesToSave.map((s) => s.startSec));
                    const seq: VideoLabTelestrationSequence = {
                      id: `tseq_${Date.now()}`,
                      name,
                      description: `${strokesToSave.length} elementos tácticos`,
                      strokes: strokesToSave.map((s) => ({
                        tool: s.tool,
                        color: s.color,
                        strokeWidth: s.strokeWidth,
                        opacity: s.opacity,
                        startSec: Math.max(0, s.startSec - minStart),
                        endSec: Math.max(2, s.endSec - minStart),
                        points: s.points,
                        text: s.text,
                        numberLabel: s.numberLabel,
                        keyframes: s.keyframes,
                      })),
                      createdAtISO: new Date().toISOString(),
                    };
                    updateWorkspace((prev) => ({
                      ...prev,
                      telestrationSequences: [seq, ...prev.telestrationSequences],
                    }));
                    notify(`Secuencia "${name}" guardada para reutilizar.`);
                  }}
                  onApplySequence={(seq, atTimeSec) => {
                    pushTelUndo(workspace.telestrations);
                    const now = new Date().toISOString();
                    const cloned: VideoLabTelestrationStroke[] = seq.strokes.map((st, idx) => ({
                      ...st,
                      id: `tel_${Date.now()}_${idx}`,
                      videoId: activeVideo.id,
                      startSec: atTimeSec + st.startSec,
                      endSec: atTimeSec + st.endSec,
                      createdAtISO: now,
                    }));
                    updateWorkspace((prev) => ({
                      ...prev,
                      telestrations: [...prev.telestrations, ...cloned],
                    }));
                    notify(`Secuencia "${seq.name}" insertada en ${formatTimecode(atTimeSec)}.`);
                  }}
                />
              )}

              {/* MODULE: PLAYER TRACKING AI (REAL CV FRAME-BY-FRAME) */}
              {activeSection === 'player_tracking' && activeVideo && (
                <PlayerTrackingAIPanel
                  activeVideo={activeVideo}
                  allTracks={workspace.playerTracks || []}
                  allLinks={workspace.tacticalLinks || []}
                  calibration={(workspace.fieldCalibrations || []).find((c) => c.videoId === activeVideo.id)}
                  clips={visibleClips}
                  telestrations={workspace.telestrations}
                  athletes={athletes}
                  institutionName={activeInstitution.name}
                  institutionCrestInitials={activeInstitution.crestInitials}
                  institutionLogoUrl={activeInstitution.logoUrl}
                  currentTimeSec={currentTimeSec}
                  isPlaying={isPlaying}
                  overlayMode={trackingOverlayMode}
                  selectedTrackId={selectedTrackId}
                  pendingPickedBox={pendingPickedBox}
                  getMediaElements={() => playerMediaRefs.current}
                  capturedFrames={capturedFrames.filter(f => f.videoId === activeVideo.id)}
                  onClearPendingBox={() => setPendingPickedBox(null)}
                  onPickDetectedBox={box => {
                    setIsPlaying(false);
                    setTrackingOverlayMode('view');
                    setPendingPickedBox(box);
                  }}
                  onSetOverlayMode={setTrackingOverlayMode}
                  onSelectTrackId={setSelectedTrackId}
                  onSeekTo={setCurrentTimeSec}
                  onPausePlayback={() => setIsPlaying(false)}
                  onUpsertTrack={(track: PlayerTrackTarget) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      playerTracks: [
                        track,
                        ...(prev.playerTracks || []).filter((t) => t.id !== track.id),
                      ],
                    }))
                  }
                  onUpdateTrack={(id, patch) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      playerTracks: (prev.playerTracks || []).map((t) =>
                        t.id === id ? { ...t, ...patch } : t
                      ),
                    }))
                  }
                  onDeleteTrack={(id) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      playerTracks: (prev.playerTracks || []).filter((t) => t.id !== id),
                      tacticalLinks: (prev.tacticalLinks || []).filter((l) => !l.trackIds.includes(id)),
                    }))
                  }
                  onDeleteAllTracksForVideo={() =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      playerTracks: (prev.playerTracks || []).filter((t) => t.videoId !== activeVideo.id),
                      tacticalLinks: (prev.tacticalLinks || []).filter((l) => l.videoId !== activeVideo.id),
                    }))
                  }
                  onAddLink={(link: TacticalLinkDistance) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      tacticalLinks: [link, ...(prev.tacticalLinks || [])],
                    }))
                  }
                  onDeleteLink={(id) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      tacticalLinks: (prev.tacticalLinks || []).filter((l) => l.id !== id),
                    }))
                  }
                  onUpdateCalibration={(patch) =>
                    updateWorkspace((prev) => {
                      const existing = (prev.fieldCalibrations || []).find((c) => c.videoId === activeVideo.id);
                      if (!existing) {
                        const created: FieldCalibration = {
                          id: `cal_${Date.now()}`,
                          videoId: activeVideo.id,
                          p1: { x: 40, y: 50 },
                          p2: { x: 60, y: 50 },
                          knownMeters: patch.knownMeters || 9.15,
                          speedUnit: patch.speedUnit || 'km/h',
                          createdAtISO: new Date().toISOString(),
                        };
                        return { ...prev, fieldCalibrations: [created, ...(prev.fieldCalibrations || [])] };
                      }
                      return {
                        ...prev,
                        fieldCalibrations: (prev.fieldCalibrations || []).map((c) =>
                          c.videoId === activeVideo.id ? { ...c, ...patch } : c
                        ),
                      };
                    })
                  }
                  onClearCalibration={() =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      fieldCalibrations: (prev.fieldCalibrations || []).filter((c) => c.videoId !== activeVideo.id),
                    }))
                  }
                  onCreateIndividualReport={(rep) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      reports: [{ ...rep, id: `rep_${Date.now()}`, createdAtISO: new Date().toISOString() }, ...prev.reports],
                    }))
                  }
                  onNotify={notify}
                />
              )}

              {/* MODULE: ANÁLISIS COLECTIVO */}
              {activeSection === 'colectivo' && activeVideo && (
                <VideoLabCollectivePanel
                  activeVideo={activeVideo}
                  currentTimeSec={currentTimeSec}
                  tracks={workspace.playerTracks || []}
                  calibration={(workspace.fieldCalibrations || []).find((c) => c.videoId === activeVideo.id)}
                  clips={visibleClips}
                  existingAnalysis={workspace.tacticalAnalyses.find((t) => t.videoId === activeVideo.id)}
                  canManage={permissions.canManageTacticsRivalsAbp}
                  onSaveTacticalAnalysis={(item: VideoLabTacticalAnalysis) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      tacticalAnalyses: [
                        item,
                        ...prev.tacticalAnalyses.filter((t) => t.id !== item.id && t.videoId !== item.videoId),
                      ],
                    }))
                  }
                  onNotify={notify}
                />
              )}

              {/* MODULE: ETIQUETADO DE ACCIONES (21+) */}
              {activeSection === 'etiquetado' && activeVideo && (
                <VideoLabEventTagger
                  videoId={activeVideo.id}
                  currentTimeSec={currentTimeSec}
                  tagCategories={workspace.tagCategories}
                  clips={visibleClips}
                  athletes={athletes}
                  canEdit={permissions.canTagEvents}
                  canManageCustomTags={permissions.canManageCustomTags}
                  onTagEvent={({
                    category,
                    teamSide,
                    outcome,
                    period,
                    playerIds,
                    playerLabels,
                    description,
                    pitchPos,
                  }) => {
                    const startSec = Math.max(0, currentTimeSec - category.preRollSec);
                    const endSec = Math.min(activeVideo.durationSec, currentTimeSec + category.postRollSec);
                    const clip: VideoLabEventClip = {
                      id: `vc_${Date.now()}`,
                      videoId: activeVideo.id,
                      startSec,
                      endSec,
                      timestampSec: currentTimeSec,
                      title: `${category.label}${playerLabels[0] ? ` · ${playerLabels[0]}` : ''}`,
                      tagCategoryId: category.id,
                      tag: category.label,
                      subcategory: category.subcategory,
                      phase: category.phase,
                      teamSide,
                      outcome,
                      period,
                      players: playerLabels,
                      playerIds,
                      description,
                      comment: '',
                      tags: [category.label, period],
                      color: category.color,
                      pitchPos,
                      sharedWithAthletes: false,
                      createdBy: user?.displayName || 'Analista',
                      createdAtISO: new Date().toISOString(),
                    };
                    updateWorkspace((prev) => ({ ...prev, clips: [...prev.clips, clip] }));
                    notify(`Evento "${category.label}" registrado en ${formatTimecode(currentTimeSec)}.`);
                  }}
                  onAddCustomCategory={(cat: VideoLabTagCategory) =>
                    updateWorkspace((prev) => ({ ...prev, tagCategories: [...prev.tagCategories, cat] }))
                  }
                  onDeleteCustomCategory={(catId) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      tagCategories: prev.tagCategories.filter((c) => c.id !== catId),
                    }))
                  }
                  onJumpToClip={jumpToClip}
                  onDeleteClip={(clipId) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      clips: prev.clips.filter((c) => c.id !== clipId),
                    }))
                  }
                />
              )}

              {/* MODULES: TÁCTICA / JUGADOR INDIVIDUAL / RIVAL / PELOTA PARADA */}
              {(activeSection === 'tactica' ||
                activeSection === 'jugador' ||
                activeSection === 'rival' ||
                activeSection === 'pelota_parada') &&
                activeVideo && (
                  <VideoLabTacticalWorkspace
                    mode={activeSection}
                    activeVideo={activeVideo}
                    videos={visibleVideos}
                    clips={visibleClips}
                    athletes={athletes}
                    initialAthleteId={handoffAthleteId}
                    initialRivalName={handoffRivalName}
                    tacticalAnalyses={workspace.tacticalAnalyses}
                    playerDossiers={workspace.playerDossiers}
                    rivalDossiers={workspace.rivalDossiers}
                    setPieces={workspace.setPieces}
                    canManage={permissions.canManageTacticsRivalsAbp}
                    onSaveTacticalAnalysis={(item: VideoLabTacticalAnalysis) =>
                      updateWorkspace((prev) => ({
                        ...prev,
                        tacticalAnalyses: [
                          item,
                          ...prev.tacticalAnalyses.filter((t) => t.id !== item.id && t.videoId !== item.videoId),
                        ],
                      }))
                    }
                    onSavePlayerDossier={(item: VideoLabPlayerDossier) =>
                      updateWorkspace((prev) => ({
                        ...prev,
                        playerDossiers: [item, ...prev.playerDossiers.filter((d) => d.athleteId !== item.athleteId)],
                      }))
                    }
                    onSaveRivalDossier={(item: VideoLabRivalDossier) =>
                      updateWorkspace((prev) => ({
                        ...prev,
                        rivalDossiers: [item, ...prev.rivalDossiers.filter((r) => r.id !== item.id)],
                      }))
                    }
                    onDeleteRivalDossier={(id) =>
                      updateWorkspace((prev) => ({
                        ...prev,
                        rivalDossiers: prev.rivalDossiers.filter((r) => r.id !== id),
                      }))
                    }
                    onSaveSetPiece={(item: VideoLabSetPieceRoutine) =>
                      updateWorkspace((prev) => ({
                        ...prev,
                        setPieces: [item, ...prev.setPieces.filter((s) => s.id !== item.id)],
                      }))
                    }
                    onDeleteSetPiece={(id) =>
                      updateWorkspace((prev) => ({
                        ...prev,
                        setPieces: prev.setPieces.filter((s) => s.id !== id),
                      }))
                    }
                    onJumpToClip={jumpToClip}
                    onGenerateReport={(payload) => {
                      const rep: VideoLabReport = {
                        id: `rep_${Date.now()}`,
                        kind: payload.kind,
                        title: payload.title,
                        subtitle: `${activeVideo.categoryName} · ${activeVideo.competition}`,
                        videoId: activeVideo.id,
                        athleteId: payload.athleteId,
                        rivalId: payload.rivalId,
                        summary: payload.summary,
                        conclusions: payload.conclusions,
                        includedClipIds: payload.clipIds,
                        capturedFrames: capturedFrames.filter(f => f.videoId === activeVideo.id).slice(0, 4),
                        createdBy: user?.displayName || 'Analista',
                        createdAtISO: new Date().toISOString(),
                      };
                      updateWorkspace((prev) => ({ ...prev, reports: [rep, ...prev.reports] }));
                      setActiveSection('informes');
                      notify('Informe generado y abierto en Informes & PDF.');
                    }}
                    onNotify={notify}
                  />
                )}

              {/* MODULE: COMPARADOR MULTI-VIDEO */}
              {activeSection === 'comparador' && activeVideo && (
                <VideoLabComparatorView
                  videos={visibleVideos}
                  clips={visibleClips}
                  playlists={visiblePlaylists}
                  activeVideoId={activeVideo.id}
                  onCaptureComparisonFrames={(frames) => {
                    const mapped: VideoLabReportFrame[] = frames.map((f, i) => ({
                      id: `cmpfr_${Date.now()}_${i}`,
                      videoId: activeVideo.id,
                      title: f.title,
                      timeLabel: f.timeLabel,
                      dataUrl: f.dataUrl,
                      note: 'Captura comparativa',
                    }));
                    setCapturedFrames((prev) => [...mapped, ...prev].slice(0, 12));
                  }}
                  onNotify={notify}
                />
              )}

              {/* MODULES: ESTADÍSTICAS & MAPAS DE CALOR / TRACKING */}
              {(activeSection === 'estadisticas' || activeSection === 'mapas_tracking') && activeVideo && (
                <VideoLabStatsAndMapsView
                  mode={activeSection}
                  activeVideo={activeVideo}
                  clips={visibleClips}
                  trackingSamples={workspace.trackingSamples}
                  playerTracks={workspace.playerTracks || []}
                  fieldCalibrations={workspace.fieldCalibrations || []}
                  athletes={athletes}
                  onJumpToClip={jumpToClip}
                />
              )}

              {/* MODULE: IA & VISIÓN ARTIFICIAL */}
              {activeSection === 'ia_vision' && activeVideo && (
                <VideoLabAIAssistantView
                  key={activeVideo.id}
                  activeVideo={activeVideo}
                  currentTimeSec={currentTimeSec}
                  clips={visibleClips}
                  tacticalAnalysis={workspace.tacticalAnalyses.find((t) => t.videoId === activeVideo.id)}
                  rivalDossier={workspace.rivalDossiers.find((r) =>
                    r.rivalName.toLowerCase().includes((activeVideo.opponent || '').toLowerCase())
                  )}
                  trackingSamples={workspace.trackingSamples}
                  athletes={athletes}
                  getCaptureFrameBase64={captureCurrentBase64Jpeg}
                  getVideoOrCanvasEl={() => playerMediaRefs.current}
                  onProposeFrame={(timeSec, observation, evidenceSource) => {
                    updateWorkspace(prev => ({ ...prev, reviewSuggestions: [{ id: `sug_${crypto.randomUUID()}`,
                      videoId: activeVideo.id, timeSec, observation, evidenceSource, status: 'pending', createdAtISO: new Date().toISOString() }, ...(prev.reviewSuggestions || [])] }));
                    notify('Propuesta guardada para revisión en la mesa de análisis.');
                  }}
                  onAddTrackingSample={(sample: Omit<VideoLabTrackingSample, 'id'>) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      trackingSamples: [...prev.trackingSamples, { ...sample, id: `trk_${Date.now()}` }],
                    }))
                  }
                  onClearTrackingForVideo={(vidId) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      trackingSamples: prev.trackingSamples.filter((s) => s.videoId !== vidId),
                    }))
                  }
                  onJumpToClip={jumpToClip}
                  onSaveDraftReport={(title, markdown, clipIds) => {
                    const rep: VideoLabReport = {
                      id: `rep_${Date.now()}`,
                      kind: 'partido',
                      title,
                      subtitle: `${activeVideo.categoryName} · ${activeVideo.competition}`,
                      videoId: activeVideo.id,
                      summary: markdown,
                      conclusions: 'Borrador asistido pendiente de revisión del analista.',
                      includedClipIds: clipIds,
                      capturedFrames: capturedFrames.filter(f => f.videoId === activeVideo.id).slice(0, 4),
                      createdBy: user?.displayName || 'Analista',
                      createdAtISO: new Date().toISOString(),
                    };
                    updateWorkspace((prev) => ({ ...prev, reports: [rep, ...prev.reports] }));
                  }}
                  onNotify={notify}
                />
              )}

              {/* MODULES: PLAYLISTS & INFORMES */}
              {(activeSection === 'playlists' || activeSection === 'informes') && activeVideo && (
                <VideoLabPlaylistsAndReportsView
                  mode={activeSection}
                  institutionName={activeInstitution.name}
                  institutionCrestInitials={activeInstitution.crestInitials}
                  institutionLogoUrl={activeInstitution.logoUrl}
                  activeVideo={activeVideo}
                  clips={visibleClips}
                  playlists={visiblePlaylists}
                  reports={workspace.reports.filter(r => !r.videoId || r.videoId === activeVideo.id)}
                  capturedFrames={capturedFrames.filter(f => f.videoId === activeVideo.id)}
                  playerTracks={workspace.playerTracks || []}
                  fieldCalibrations={workspace.fieldCalibrations || []}
                  athletes={athletes}
                  canEdit={permissions.canEditClipsAndCompilations}
                  canShare={permissions.canShareContent}
                  onCreatePlaylist={(pl) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      playlists: [
                        { ...pl, id: `pl_${Date.now()}`, createdAtISO: new Date().toISOString() },
                        ...prev.playlists,
                      ],
                    }))
                  }
                  onUpdatePlaylist={(id, patch) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      playlists: prev.playlists.map((p) => (p.id === id ? { ...p, ...patch } : p)),
                    }))
                  }
                  onDeletePlaylist={(id) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      playlists: prev.playlists.filter((p) => p.id !== id),
                    }))
                  }
                  onLaunchPresentation={(pl, targetClips) =>
                    setPresentationState({ open: true, playlist: pl, clips: targetClips })
                  }
                  onSharePlaylistQR={(pl) =>
                    openSmartQR({
                      code: `SP-VL-PL-${pl.id.slice(-6).toUpperCase()}`,
                      type: 'public_card',
                      institutionId: activeInstitution.id,
                      targetId: pl.id,
                      title: pl.name,
                      subtitle: `${pl.targetAudience} · ${pl.clipIds.length} clips en VideoLab PRO`,
                      metadata: { Institución: activeInstitution.name, Audiencia: pl.targetAudience },
                    })
                  }
                  onCreateReport={(rep) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      reports: [{ ...rep, id: `rep_${Date.now()}`, createdAtISO: new Date().toISOString() }, ...prev.reports],
                    }))
                  }
                  onUpdateReport={(id, patch) => updateWorkspace(prev => ({ ...prev, reports: prev.reports.map(r => r.id === id ? { ...r, ...patch } : r) }))}
                  onDeleteReport={(id) =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      reports: prev.reports.filter((r) => r.id !== id),
                    }))
                  }
                  onNotify={notify}
                />
              )}
            </>
          )}

          {/* Preserved AX-12-046 / AX-12-083 Workbench */}
          {permissions.isStaffAnalyst && (
            <Stage12CapabilityWorkbench
              lockedCapabilityCodes={['AX-12-046', 'AX-12-083']}
              showAuditMatrix={false}
              compactMode={true}
              title="Debriefing en Video, Análisis Práctico de Sesiones y Taller VideoLab para Staff"
              subtitle="Devolución guiada sobre grabaciones prácticas de enseñanza y talleres de lectura táctica con trazabilidad."
            />
          )}
        </main>
      </div>

      {/* VESTUARIO FULLSCREEN PRESENTATION MODAL */}
      {presentationState.open && legacyPresentationProject && presentationState.clips.length > 0 && (
        <VideoLabPresentationModal
          project={legacyPresentationProject}
          playlist={toLegacyPlaylist(presentationState.playlist)}
          clips={toLegacyClips(presentationState.clips)}
          resolvedVideoUrl={effectiveVideoUrl}
          resolvedYoutubeId={activeVideo?.youtubeId || null}
          drawSimFrame={(ctx, w, h, t, lbl) =>
            drawTacticalBroadcastSimFrame(ctx, w, h, t, lbl, activeVideo?.sportKind || 'Fútbol')
          }
          onClose={() => setPresentationState({ open: false, playlist: null, clips: [] })}
        />
      )}

      {studioToast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900/95 border border-white/15 text-xs font-medium text-slate-100 shadow-2xl">
          {studioToast}
        </div>
      )}
    </div>
  );
};
