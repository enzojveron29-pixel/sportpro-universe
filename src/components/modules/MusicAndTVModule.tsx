import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Clock,
  Disc3,
  ExternalLink,
  FastForward,
  Flame,
  Heart,
  ListMusic,
  ListPlus,
  Loader2,
  Maximize2,
  Megaphone,
  Minimize2,
  MonitorPlay,
  Music,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Rewind,
  RotateCcw,
  Save,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  Tv,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { MusicTrack, YouTubeSearchResult } from '../../types/sportpro';
import { MediaAttachment, saveEntityMedia } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import { CrimsonSectionBanner } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { Stage10CapabilityWorkbench } from './shared/Stage10CapabilityWorkbench';
import { Stage13CapabilityWorkbench } from './shared/Stage13CapabilityWorkbench';
import { GymTvQrAttendanceCard, GymTvSchedulePanel } from '../GymTvWidgets';

type StudioTab = 'buscador' | 'cola' | 'favoritas' | 'tv_config' | 'presets';
type SearchFilterMode = 'all' | 'mix' | 'live' | 'hiit';

interface TVBoardConfig {
  layout: 'split_hiit' | 'video_focus' | 'wod_board';
  tickerText: string;
  wodTitle: string;
  wodLines: string;
  showClock: boolean;
  showNextTrack: boolean;
}

interface SavedPlaylistPreset {
  id: string;
  name: string;
  description: string;
  tracks: MusicTrack[];
}

const QUICK_SEARCH_PRESETS = [
  'Workout gym motivation 2026',
  'Electrónica cardio 130 BPM',
  'Reggaeton entrenamiento',
  'Rock nacional estadio',
  'Lofi focus estudio táctico',
  'Cumbia vestuario fiesta',
  'Techno HIIT running',
  'Música relajación elongación',
];

const CURATED_CLUB_PRESETS: SavedPlaylistPreset[] = [
  {
    id: 'preset_hiit',
    name: 'Cardio & HIIT Alta Intensidad',
    description: 'Sesiones de alto ritmo 128–140 BPM para circuito y sala.',
    tracks: [
      {
        id: 'pr_h1',
        title: 'Workout & Cardio Power Mix 130 BPM',
        artist: 'Gym & Fitness Radio',
        bpm: 130,
        durationSec: 2140,
        youtubeId: '5qap5aO4i9A',
        thumbnailUrl: 'https://i.ytimg.com/vi/5qap5aO4i9A/hqdefault.jpg',
        category: 'Cardio & HIIT',
      },
      {
        id: 'pr_h2',
        title: 'HIIT Velocity Protocol (Sintetizador BPM)',
        artist: 'Apex Audio Lab',
        bpm: 138,
        durationSec: 188,
        category: 'HIIT & Tabata',
      },
    ],
  },
  {
    id: 'preset_focus',
    name: 'Sala VideoLab & Foco Táctico',
    description: 'Audio instrumental continuo para análisis de partido y recuperación.',
    tracks: [
      {
        id: 'pr_f1',
        title: 'Beats to Relax / Tactical Video Study',
        artist: 'Lofi Girl · Focus',
        bpm: 92,
        durationSec: 0,
        youtubeId: 'jfKfPfyJRdk',
        thumbnailUrl: 'https://i.ytimg.com/vi/jfKfPfyJRdk/hqdefault.jpg',
        category: 'Táctica & Foco',
        isLive: true,
      },
      {
        id: 'pr_f2',
        title: 'Stadium Pulse Warmup (Sintetizador BPM)',
        artist: 'SportPro Beats',
        bpm: 124,
        durationSec: 215,
        category: 'Entrada en calor',
      },
    ],
  },
];

const ROOM_AMBIENCE_MODES = [
  { id: 'warmup', label: 'Entrada en Calor', query: 'warmup workout music 120 bpm', layout: 'split_hiit' as const, work: 40, rest: 20 },
  { id: 'hiit', label: 'HIIT Potencia', query: 'tabata workout music 140 bpm', layout: 'split_hiit' as const, work: 45, rest: 15 },
  { id: 'strength', label: 'Musculación', query: 'gym rock hip hop workout mix', layout: 'wod_board' as const, work: 60, rest: 30 },
  { id: 'locker', label: 'Vestuario / Partido', query: 'cumbia fiesta vestuario argentina mix', layout: 'video_focus' as const, work: 30, rest: 15 },
  { id: 'recovery', label: 'Elongación & Calma', query: 'ambient chill stretch yoga music', layout: 'video_focus' as const, work: 45, rest: 15 },
];

const DEFAULT_TV_CONFIG: TVBoardConfig = {
  layout: 'split_hiit',
  tickerText: 'Hidratación obligatoria cada 15 min · Evaluaciones físicas Viernes 17:00 hs · Recordar toalla en sala',
  wodTitle: 'Circuito Metabólico Sala Principal',
  wodLines: '40" Kettlebell Swing · 40" Box Jump · 40" Battle Rope · 40" Remo Ergómetro · 20" Transición',
  showClock: true,
  showNextTrack: true,
};

function formatTimeMMSS(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const total = Math.floor(sec);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function extractYoutubeId(input: string): string | null {
  const raw = input.trim();
  const match =
    raw.match(/(?:v=|youtu\.be\/|shorts\/|live\/|embed\/)([a-zA-Z0-9_-]{11})/) ||
    raw.match(/^([a-zA-Z0-9_-]{11})$/);
  return match ? match[1] : null;
}

export const MusicAndTVModule: React.FC = () => {
  const {
    activeInstitution,
    theme,
    playlist,
    currentTrack,
    musicPlaying,
    musicVolume,
    musicMuted,
    musicShuffle,
    musicRepeat,
    musicPlaybackRate,
    musicProgressSec,
    musicDurationSec,
    toggleMusicPlay,
    selectTrack,
    playExternalTrack,
    playNextInQueue,
    appendTrackToQueue,
    clearPlaylistQueue,
    replacePlaylist,
    favoriteTracks,
    toggleFavoriteTrack,
    isTrackFavorite,
    musicSleepRemainingSec,
    setMusicSleepTimer,
    musicDucking,
    toggleMusicDucking,
    nextTrack,
    prevTrack,
    seekMusicBy,
    seekMusicTo,
    setMusicVolume,
    adjustMusicVolume,
    toggleMusicMute,
    toggleMusicShuffle,
    cycleMusicRepeat,
    setMusicPlaybackRate,
    addPlaylistTrack,
    removePlaylistTrack,
    movePlaylistTrack,
    setGymTvModalOpen,
    hiitPhase,
    hiitSecondsLeft,
    hiitRound,
    hiitTotalRounds,
    hiitWorkSec,
    hiitRestSec,
    hiitRunning,
    setHiitConfig,
    toggleHiit,
    resetHiit,
  } = useSportPro();

  const isDark = theme === 'dark';

  // Studio tabs & paginated search state
  const [activeTab, setActiveTab] = useState<StudioTab>('buscador');
  const [ytQuery, setYtQuery] = useState('workout gym music 2026');
  const [ytFilterMode, setYtFilterMode] = useState<SearchFilterMode>('all');
  const [ytResults, setYtResults] = useState<YouTubeSearchResult[]>([]);
  const [ytNextContinuation, setYtNextContinuation] = useState<string | null>(null);
  const [ytLoading, setYtLoading] = useState(false);
  const [ytLoadingMore, setYtLoadingMore] = useState(false);
  const [ytError, setYtError] = useState<string | null>(null);

  // Pagination state (1, 2, 3...)
  const [resultsPage, setResultsPage] = useState(1);
  const [resultsPerPage, setResultsPerPage] = useState(10);

  const [recentQueries, setRecentQueries] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('sportpro_yt_recent_queries');
      return saved ? (JSON.parse(saved) as string[]) : ['workout gym music', 'lofi focus', 'cumbia vestuario'];
    } catch {
      return ['workout gym music', 'lofi focus'];
    }
  });

  // Manual URL / Playlist creation state
  const [manualTitle, setManualTitle] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [customPresetName, setCustomPresetName] = useState('');
  const [presetMedia, setPresetMedia] = useState<MediaAttachment[]>([]);
  const [savedPresets, setSavedPresets] = useState<SavedPlaylistPreset[]>(() => {
    try {
      const raw = localStorage.getItem('sportpro_music_presets');
      return raw ? (JSON.parse(raw) as SavedPlaylistPreset[]) : CURATED_CLUB_PRESETS;
    } catch {
      return CURATED_CLUB_PRESETS;
    }
  });

  // TV Screen Config persisted for GymScreenTVModal
  const tvConfigKey = `sportpro_tv_config_${activeInstitution.id}`;
  const [tvConfig, setTvConfig] = useState<TVBoardConfig>(() => {
    try {
      const raw = localStorage.getItem(tvConfigKey);
      return raw ? ({ ...DEFAULT_TV_CONFIG, ...JSON.parse(raw) } as TVBoardConfig) : DEFAULT_TV_CONFIG;
    } catch {
      return DEFAULT_TV_CONFIG;
    }
  });

  const [workDraft, setWorkDraft] = useState(hiitWorkSec);
  const [restDraft, setRestDraft] = useState(hiitRestSec);
  const [roundsDraft, setRoundsDraft] = useState(hiitTotalRounds);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  // Studio Fullscreen (uses document.documentElement so GlobalMediaEngine stays mounted & visible!)
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tvHudOverlay, setTvHudOverlay] = useState(true);
  const [nowClock, setNowClock] = useState(() =>
    new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
  );

  // Persist presets & TV config
  useEffect(() => {
    try {
      setCloudLocalItem('sportpro_music_presets', JSON.stringify(savedPresets));
    } catch {
      // Ignore storage error
    }
  }, [savedPresets]);

  useEffect(() => {
    try {
      setCloudLocalItem(tvConfigKey, JSON.stringify(tvConfig));
    } catch {
      // Ignore storage error
    }
  }, [tvConfig, tvConfigKey]);

  useEffect(() => {
    const t = window.setInterval(() => {
      setNowClock(new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }));
    }, 15000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      setGymTvModalOpen(true);
    }
  }, [setGymTvModalOpen]);

  // YouTube Unlimited Search fetch (multi-batch + continuation)
  const runYouTubeSearch = useCallback(
    async (queryToRun: string, modeOverride?: SearchFilterMode) => {
      const cleanQ = queryToRun.trim();
      if (!cleanQ) return;

      const directId = extractYoutubeId(cleanQ);
      if (directId) {
        playExternalTrack(
          {
            title: `Video YouTube (${directId})`,
            artist: 'Enlace directo YouTube',
            bpm: 128,
            durationSec: 240,
            youtubeId: directId,
            thumbnailUrl: `https://i.ytimg.com/vi/${directId}/hqdefault.jpg`,
            category: 'Enlace directo',
          },
          true
        );
        setStatusFeedback(`Reproduciendo enlace directo de YouTube (${directId}).`);
        return;
      }

      setYtLoading(true);
      setYtError(null);
      setResultsPage(1);
      const effectiveMode = modeOverride ?? ytFilterMode;

      try {
        const res = await fetch(
          `/api/youtube/search?q=${encodeURIComponent(cleanQ)}&mode=${encodeURIComponent(effectiveMode)}`
        );
        const data = (await res.json()) as {
          results?: YouTubeSearchResult[];
          nextContinuation?: string | null;
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error || 'No se pudo completar la búsqueda en YouTube.');
        }
        setYtResults(data.results ?? []);
        setYtNextContinuation(data.nextContinuation ?? null);
        setRecentQueries((prev) => {
          const next = [cleanQ, ...prev.filter((q) => q.toLowerCase() !== cleanQ.toLowerCase())].slice(0, 8);
          try {
            setCloudLocalItem('sportpro_yt_recent_queries', JSON.stringify(next));
          } catch {
            // Ignore
          }
          return next;
        });
      } catch (err) {
        setYtError(err instanceof Error ? err.message : 'Error consultando YouTube.');
      } finally {
        setYtLoading(false);
      }
    },
    [ytFilterMode, playExternalTrack]
  );

  const loadMoreFromYouTube = useCallback(async () => {
    if (!ytNextContinuation || ytLoadingMore) return;
    setYtLoadingMore(true);
    try {
      const res = await fetch(
        `/api/youtube/search?continuation=${encodeURIComponent(ytNextContinuation)}`
      );
      const data = (await res.json()) as {
        results?: YouTubeSearchResult[];
        nextContinuation?: string | null;
      };
      if (res.ok && Array.isArray(data.results)) {
        const incoming = data.results;
        setYtResults((prev) => {
          const seenIds = new Set(prev.map((v) => v.videoId));
          const uniqueNew = incoming.filter((v) => !seenIds.has(v.videoId));
          return [...prev, ...uniqueNew];
        });
        setYtNextContinuation(data.nextContinuation ?? null);
        setStatusFeedback(`Se sumaron ${incoming.length} resultados adicionales de YouTube.`);
      }
    } catch {
      // Ignore transient load-more failure
    } finally {
      setYtLoadingMore(false);
    }
  }, [ytNextContinuation, ytLoadingMore]);

  useEffect(() => {
    void runYouTubeSearch('workout gym music 2026', 'all');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.code === 'Space') {
        e.preventDefault();
        toggleMusicPlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        seekMusicBy(10);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        seekMusicBy(-10);
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        adjustMusicVolume(5);
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        adjustMusicVolume(-5);
      } else if (e.key.toLowerCase() === 'm') {
        toggleMusicMute();
      } else if (e.key.toLowerCase() === 'f') {
        void toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleMusicPlay, seekMusicBy, adjustMusicVolume, toggleMusicMute, toggleFullscreen]);

  // Pagination math
  const totalPages = Math.max(1, Math.ceil(ytResults.length / resultsPerPage));
  const safePage = Math.min(resultsPage, totalPages);
  const paginatedResults = useMemo(() => {
    const start = (safePage - 1) * resultsPerPage;
    return ytResults.slice(start, start + resultsPerPage);
  }, [ytResults, safePage, resultsPerPage]);

  const pageNumbers = useMemo(() => {
    const pages: (number | 'dots')[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i += 1) pages.push(i);
    } else {
      pages.push(1);
      if (safePage > 3) pages.push('dots');
      const start = Math.max(2, safePage - 1);
      const end = Math.min(totalPages - 1, safePage + 1);
      for (let i = start; i <= end; i += 1) pages.push(i);
      if (safePage < totalPages - 2) pages.push('dots');
      pages.push(totalPages);
    }
    return pages;
  }, [totalPages, safePage]);

  const queueIndex = useMemo(
    () => playlist.findIndex((t) => t.id === currentTrack.id),
    [playlist, currentTrack.id]
  );

  const nextInQueue = useMemo(() => {
    if (playlist.length <= 1) return null;
    const idx = queueIndex >= 0 ? queueIndex : 0;
    return playlist[(idx + 1) % playlist.length];
  }, [playlist, queueIndex]);

  const effectiveDuration = musicDurationSec > 0 ? musicDurationSec : currentTrack.durationSec || 215;
  const progressPct = currentTrack.isLive
    ? 100
    : Math.min(100, Math.max(0, (musicProgressSec / Math.max(1, effectiveDuration)) * 100));

  const showNotice = (msg: string) => {
    setStatusFeedback(msg);
    window.setTimeout(() => setStatusFeedback((cur) => (cur === msg ? null : cur)), 4000);
  };

  const toMusicTrack = (video: YouTubeSearchResult): Omit<MusicTrack, 'id'> => ({
    title: video.title,
    artist: video.channelTitle,
    bpm: 128,
    durationSec: video.durationSec,
    youtubeId: video.videoId,
    thumbnailUrl: video.thumbnailUrl,
    isLive: video.isLive,
    category: 'YouTube',
  });

  const handleSaveCurrentAsPreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customPresetName.trim() || playlist.length === 0) return;
    const preset: SavedPlaylistPreset = {
      id: `preset_${Date.now()}`,
      name: customPresetName.trim(),
      description: `${playlist.length} pistas guardadas en ${activeInstitution.name}`,
      tracks: [...playlist],
    };
    if (presetMedia.length > 0) {
      saveEntityMedia(preset.id, presetMedia);
    }
    setSavedPresets((prev) => [preset, ...prev]);
    setCustomPresetName('');
    setPresetMedia([]);
    showNotice(`Playlist "${preset.name}" guardada en la biblioteca del club.`);
  };

  const handleLoadPreset = (preset: SavedPlaylistPreset) => {
    if (preset.tracks.length === 0) return;
    replacePlaylist(preset.tracks, true);
    showNotice(`Playlist "${preset.name}" cargada en el reproductor.`);
  };

  const handleApplyAmbience = (mode: (typeof ROOM_AMBIENCE_MODES)[number]) => {
    setTvConfig((prev) => ({ ...prev, layout: mode.layout }));
    setHiitConfig(mode.work, mode.rest, roundsDraft);
    setWorkDraft(mode.work);
    setRestDraft(mode.rest);
    setYtQuery(mode.query);
    setActiveTab('buscador');
    void runYouTubeSearch(mode.query, 'all');
    showNotice(`Perfil "${mode.label}" aplicado al estudio y Modo TV.`);
  };

  const surfaceClass = isDark
    ? 'sp-neon-card text-slate-100'
    : 'bg-white border border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';
  const dividerClass = isDark ? 'divide-white/10' : 'divide-slate-200';
  const currentIsFav = isTrackFavorite(currentTrack);

  return (
    <div className="space-y-6">
      {/* Header */}
      <CrimsonSectionBanner
        title="Música & Modo Pantalla TV"
        subtitle={`Ambientación, YouTube Paginado y Pantallas de Sala · ${activeInstitution.name}`}
        icon={<Music className="w-5 h-5" />}
        helpId="musica"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={toggleMusicDucking}
                title="Bajar volumen al 20% temporalmente para dar avisos en sala"
                className={`px-3.5 py-2 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  musicDucking
                    ? 'bg-amber-500/15 border-amber-500 text-amber-500'
                    : isDark
                    ? 'border-white/15 bg-[#0B0E14] hover:bg-white/5 text-slate-200'
                    : 'border-slate-300 bg-white hover:bg-slate-50 text-slate-800'
                }`}
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>{musicDucking ? 'Restaurar Volumen' : 'Atenuar para Aviso'}</span>
              </button>
              <HelpInfoButton helpId="musica.btn_atenuar" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                className={`px-3.5 py-2 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  isDark
                    ? 'border-white/15 bg-[#0B0E14] hover:bg-white/5 text-slate-200'
                    : 'border-slate-300 bg-white hover:bg-slate-50 text-slate-800'
                }`}
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                <span>{isFullscreen ? 'Salir de Pantalla Completa' : 'Pantalla Completa'}</span>
              </button>
              <HelpInfoButton helpId="musica.btn_fullscreen" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setGymTvModalOpen(true)}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Tv className="w-3.5 h-3.5" />
                <span>Abrir Modo Pantalla TV</span>
              </button>
              <HelpInfoButton helpId="musica.btn_tv" size="xs" />
            </div>
          </div>
        }
      />

      {/* Room Ambience Presets Strip */}
      <div
        className={`p-3 ${surfaceClass} flex flex-wrap items-center justify-between gap-3`}
        style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`text-xs font-medium mr-1 inline-flex items-center gap-1 ${mutedText}`}>
            <span>Ambientes de sala:</span>
            <HelpInfoButton helpId="musica.ambientes" size="xs" />
          </span>
          {ROOM_AMBIENCE_MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => handleApplyAmbience(mode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isDark ? 'bg-white/5 hover:bg-white/10 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        {/* Sleep Timer selector */}
        <div className="flex items-center gap-2 text-xs shrink-0">
          <Clock className={`w-3.5 h-3.5 ${musicSleepRemainingSec !== null ? 'text-rose-500' : mutedText}`} />
          <span className={mutedText}>Auto-pausa:</span>
          <select
            value=""
            onChange={(e) => {
              const v = Number(e.target.value);
              setMusicSleepTimer(v === 0 ? null : v);
              showNotice(v === 0 ? 'Temporizador de apagado cancelado.' : `La música se pausará en ${v} minutos.`);
            }}
            aria-label="Temporizador de apagado automático"
            className={`px-2 py-1 rounded-lg border text-xs font-mono ${
              isDark ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100' : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <option value="" disabled>
              {musicSleepRemainingSec !== null
                ? `En ${formatTimeMMSS(musicSleepRemainingSec)}`
                : 'Desactivado'}
            </option>
            <option value="0">Desactivar</option>
            <option value="15">15 min</option>
            <option value="30">30 min</option>
            <option value="45">45 min</option>
            <option value="60">60 min</option>
          </select>
        </div>
      </div>

      {statusFeedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border text-xs ${
            isDark
              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span>{statusFeedback}</span>
          <button
            type="button"
            onClick={() => setStatusFeedback(null)}
            aria-label="Cerrar aviso"
            className="p-1 rounded hover:bg-black/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* MAIN STUDIO SPLIT: LEFT = VIDEO PLAYER + TRANSPORT DECK | RIGHT = PAGINATED YOUTUBE SEARCH / QUEUE / TV */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (7 cols): Video Stage + Full Transport Console */}
        <div className="xl:col-span-7 space-y-4">
          {/* Fullscreen-capable Player Stage */}
          <div
            className={`overflow-hidden ${
              isFullscreen
                ? 'fixed inset-0 z-50 bg-slate-950 border-0 flex flex-col justify-between p-4 sm:p-6'
                : surfaceClass
            }`}
            style={!isFullscreen ? ({ '--neon-accent': '#C83246' } as React.CSSProperties) : undefined}
          >
            {/* Video Slot (GlobalMediaEngine snaps into #sp-studio-video-slot seamlessly!) or Local BPM Visualizer */}
            <div className={`relative bg-black ${isFullscreen ? 'flex-1 min-h-0 rounded-xl overflow-hidden' : 'aspect-video'}`}>
              {currentTrack.youtubeId ? (
                <div id="sp-studio-video-slot" className="w-full h-full" />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-white bg-gradient-to-br from-slate-950 via-slate-900 to-rose-950/50 space-y-5">
                  <div className="w-20 h-20 rounded-full border border-white/15 bg-white/5 flex items-center justify-center">
                    <Disc3 className={`w-10 h-10 text-rose-500 ${musicPlaying ? 'animate-spin' : ''}`} />
                  </div>
                  <div className="text-center space-y-1 max-w-md">
                    <p className="text-xs font-mono text-slate-400">
                      {currentTrack.category || 'Audio Interno'} · {currentTrack.bpm} BPM
                    </p>
                    <h3 className="text-xl font-display font-bold">{currentTrack.title}</h3>
                    <p className="text-xs text-slate-400">{currentTrack.artist}</p>
                  </div>

                  <div className="flex items-end gap-1.5 h-10" aria-hidden="true">
                    {[35, 65, 90, 50, 80, 95, 60, 75, 45, 85, 55, 70].map((h, i) => (
                      <div
                        key={i}
                        className="w-2 rounded-sm bg-rose-500/85 transition-all duration-300"
                        style={{
                          height: musicPlaying ? `${((h + (musicProgressSec * 13 + i * 17) % 40) % 85) + 15}%` : '18%',
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {isFullscreen && tvHudOverlay && (
                <div className="absolute top-3 left-3 right-3 z-[65] pointer-events-none flex items-start justify-between gap-3">
                  <div className="bg-black/75 backdrop-blur-md border border-white/15 rounded-lg px-3.5 py-2 text-white">
                    <p className="text-[11px] text-slate-300">{activeInstitution.name}</p>
                    <p className="text-sm font-semibold truncate max-w-sm">{currentTrack.title}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="bg-black/75 backdrop-blur-md border border-white/15 rounded-lg px-3.5 py-2 text-white text-right font-mono tabular-nums">
                      <p className="text-[11px] text-emerald-400">
                        {hiitPhase === 'work' ? 'TRABAJO' : 'PAUSA'} · R{hiitRound}/{hiitTotalRounds}
                      </p>
                      <p className="text-lg font-bold">{hiitSecondsLeft}s</p>
                    </div>
                    {tvConfig.showClock && (
                      <div className="bg-black/75 backdrop-blur-md border border-white/15 rounded-lg px-3.5 py-2 text-white font-mono tabular-nums text-lg font-bold">
                        {nowClock}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Transport & Audio Console */}
            <div className={`p-4 sm:p-5 space-y-4 ${isFullscreen ? 'text-white bg-slate-900/95 mt-3 rounded-xl border border-white/10' : ''}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className={`text-xs truncate ${isFullscreen ? 'text-slate-400' : mutedText}`}>
                    {currentTrack.artist} · {currentTrack.youtubeId ? 'YouTube' : `${currentTrack.bpm} BPM`}
                    {nextInQueue ? ` · Siguiente: ${nextInQueue.title}` : ''}
                  </p>
                  <h2 className="text-base sm:text-lg font-display font-bold truncate mt-0.5">
                    {currentTrack.title}
                  </h2>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleFavoriteTrack(currentTrack)}
                    title={currentIsFav ? 'Quitar de favoritas' : 'Guardar en favoritas'}
                    className={`p-2 rounded-lg border cursor-pointer transition-colors ${
                      currentIsFav
                        ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                        : isDark || isFullscreen
                        ? 'border-white/15 hover:bg-white/10 text-slate-300'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${currentIsFav ? 'fill-rose-500' : ''}`} />
                  </button>

                  {currentTrack.youtubeId && (
                    <a
                      href={`https://www.youtube.com/watch?v=${currentTrack.youtubeId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`px-2.5 py-1.5 rounded-lg border text-xs inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                        isDark || isFullscreen
                          ? 'border-white/15 hover:bg-white/10 text-slate-300'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                      }`}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>YouTube</span>
                    </a>
                  )}

                  {isFullscreen && (
                    <button
                      type="button"
                      onClick={() => setTvHudOverlay((v) => !v)}
                      className="px-2.5 py-1.5 rounded-lg border border-white/15 text-xs text-slate-200 cursor-pointer"
                    >
                      {tvHudOverlay ? 'Ocultar HUD' : 'Mostrar HUD'}
                    </button>
                  )}
                </div>
              </div>

              {/* Seekable Timeline Bar */}
              <div className="space-y-1.5">
                <input
                  type="range"
                  min={0}
                  max={currentTrack.isLive ? 100 : Math.max(1, Math.floor(effectiveDuration))}
                  value={currentTrack.isLive ? 100 : Math.min(Math.floor(effectiveDuration), Math.floor(musicProgressSec))}
                  disabled={Boolean(currentTrack.isLive)}
                  onChange={(e) => seekMusicTo(Number(e.target.value))}
                  aria-label="Posición de reproducción"
                  className="w-full accent-rose-500 cursor-pointer h-1.5"
                />
                <div className={`flex items-center justify-between text-[11px] font-mono tabular-nums ${isFullscreen ? 'text-slate-400' : mutedText}`}>
                  <span>{currentTrack.isLive ? 'TRANSMISIÓN EN VIVO' : formatTimeMMSS(musicProgressSec)}</span>
                  <span>
                    {currentTrack.isLive ? 'LIVE' : formatTimeMMSS(effectiveDuration)} · {Math.round(progressPct)}%
                  </span>
                </div>
              </div>

              {/* Main Transport Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={toggleMusicShuffle}
                    title="Reproducción aleatoria"
                    className={`p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                      musicShuffle
                        ? 'bg-rose-500/15 border-rose-500 text-rose-500'
                        : isDark || isFullscreen
                        ? 'border-white/10 text-slate-400 hover:text-white'
                        : 'border-slate-200 text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <Shuffle className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={prevTrack}
                    title="Pista anterior"
                    className={`p-2 rounded-lg border cursor-pointer transition-colors ${
                      isDark || isFullscreen
                        ? 'border-white/10 hover:bg-white/10 text-white'
                        : 'border-slate-200 hover:bg-slate-100 text-slate-800'
                    }`}
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => seekMusicBy(-10)}
                    title="Retroceder 10 segundos"
                    className={`px-2.5 py-2 rounded-lg border text-xs font-mono inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      isDark || isFullscreen
                        ? 'border-white/10 hover:bg-white/10 text-slate-200'
                        : 'border-slate-200 hover:bg-slate-100 text-slate-800'
                    }`}
                  >
                    <Rewind className="w-3.5 h-3.5" />
                    <span>10s</span>
                  </button>

                  <button
                    type="button"
                    onClick={toggleMusicPlay}
                    className="px-5 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    {musicPlaying ? (
                      <>
                        <Pause className="w-4 h-4" />
                        <span>Pausar</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        <span>Reproducir</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => seekMusicBy(10)}
                    title="Adelantar 10 segundos"
                    className={`px-2.5 py-2 rounded-lg border text-xs font-mono inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      isDark || isFullscreen
                        ? 'border-white/10 hover:bg-white/10 text-slate-200'
                        : 'border-slate-200 hover:bg-slate-100 text-slate-800'
                    }`}
                  >
                    <span>10s</span>
                    <FastForward className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => seekMusicBy(30)}
                    title="Adelantar 30 segundos"
                    className={`hidden sm:inline-flex px-2.5 py-2 rounded-lg border text-xs font-mono items-center gap-1 cursor-pointer transition-colors ${
                      isDark || isFullscreen
                        ? 'border-white/10 hover:bg-white/10 text-slate-200'
                        : 'border-slate-200 hover:bg-slate-100 text-slate-800'
                    }`}
                  >
                    <span>+30s</span>
                  </button>

                  <button
                    type="button"
                    onClick={nextTrack}
                    title="Siguiente pista"
                    className={`p-2 rounded-lg border cursor-pointer transition-colors ${
                      isDark || isFullscreen
                        ? 'border-white/10 hover:bg-white/10 text-white'
                        : 'border-slate-200 hover:bg-slate-100 text-slate-800'
                    }`}
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={cycleMusicRepeat}
                    title={`Repetir: ${musicRepeat}`}
                    className={`p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                      musicRepeat !== 'off'
                        ? 'bg-rose-500/15 border-rose-500 text-rose-500'
                        : isDark || isFullscreen
                        ? 'border-white/10 text-slate-400 hover:text-white'
                        : 'border-slate-200 text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {musicRepeat === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
                  </button>
                </div>

                {/* Volume Down / Slider / Volume Up / Speed / Fullscreen */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleMusicMute}
                    title={musicMuted ? 'Activar sonido' : 'Silenciar'}
                    className={`p-2 rounded-lg border cursor-pointer ${
                      musicMuted
                        ? 'border-amber-500/40 bg-amber-500/10 text-amber-400'
                        : isDark || isFullscreen
                        ? 'border-white/10 text-slate-300 hover:bg-white/10'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {musicMuted || musicVolume === 0 ? (
                      <VolumeX className="w-4 h-4" />
                    ) : musicVolume < 50 ? (
                      <Volume1 className="w-4 h-4" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => adjustMusicVolume(-10)}
                    title="Bajar volumen (-10%)"
                    className={`px-2 py-1.5 rounded-lg border text-xs font-mono cursor-pointer ${
                      isDark || isFullscreen
                        ? 'border-white/10 hover:bg-white/10 text-slate-200'
                        : 'border-slate-200 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    Vol -
                  </button>

                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={musicMuted ? 0 : musicVolume}
                    onChange={(e) => setMusicVolume(Number(e.target.value))}
                    aria-label="Control de volumen"
                    className="w-20 sm:w-24 accent-rose-500 cursor-pointer"
                  />

                  <button
                    type="button"
                    onClick={() => adjustMusicVolume(10)}
                    title="Subir volumen (+10%)"
                    className={`px-2 py-1.5 rounded-lg border text-xs font-mono cursor-pointer ${
                      isDark || isFullscreen
                        ? 'border-white/10 hover:bg-white/10 text-slate-200'
                        : 'border-slate-200 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    Vol +
                  </button>

                  <span className="text-xs font-mono tabular-nums w-9 text-right">
                    {musicMuted ? '0%' : `${musicVolume}%`}
                  </span>

                  <select
                    value={musicPlaybackRate}
                    onChange={(e) => setMusicPlaybackRate(Number(e.target.value))}
                    aria-label="Velocidad de reproducción"
                    className={`px-2 py-1.5 rounded-lg border text-xs font-mono ${
                      isDark || isFullscreen
                        ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100'
                        : 'bg-white border-slate-200 text-slate-800'
                    }`}
                  >
                    {[0.75, 1, 1.25, 1.5, 2].map((rate) => (
                      <option key={rate} value={rate}>
                        {rate}x
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => void toggleFullscreen()}
                    title="Pantalla completa"
                    className={`p-2 rounded-lg border cursor-pointer ${
                      isDark || isFullscreen
                        ? 'border-white/10 hover:bg-white/10 text-slate-200'
                        : 'border-slate-200 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <p className={`text-[11px] ${isFullscreen ? 'text-slate-400' : mutedText}`}>
                Atajos: Espacio (Pausa/Play) · Izq/Der (-10s/+10s) · Arr/Abj (Volumen) · M (Silenciar) · F (Pantalla Completa)
              </p>
            </div>
          </div>

          {/* Live HIIT Quick Sync Bar */}
          <div
            className={`p-4 ${surfaceClass} flex flex-wrap items-center justify-between gap-3`}
            style={{ '--neon-accent': '#C96846' } as React.CSSProperties}
          >
            <div className="flex items-center gap-3">
              <Flame className="w-5 h-5 text-rose-500" />
              <div>
                <p className="text-xs font-semibold">
                  Timer HIIT en Sala · {hiitPhase === 'work' ? 'Bloque Trabajo' : 'Recuperación'} ({hiitSecondsLeft}s)
                </p>
                <p className={`text-[11px] font-mono tabular-nums ${mutedText}`}>
                  Ronda {hiitRound}/{hiitTotalRounds} · {hiitWorkSec}s trabajo / {hiitRestSec}s pausa
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleHiit}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold cursor-pointer"
              >
                {hiitRunning ? 'Pausar Timer' : 'Iniciar Timer'}
              </button>
              <button
                type="button"
                onClick={resetHiit}
                className={`p-1.5 rounded-lg border cursor-pointer ${
                  isDark ? 'border-white/10 hover:bg-white/5' : 'border-slate-200 hover:bg-slate-50'
                }`}
                title="Reiniciar HIIT"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (5 cols): Paginated YouTube Search + Queue + Favorites + TV Config + Presets */}
        <div className="xl:col-span-5 space-y-4">
          <div
            className={`flex flex-wrap items-center gap-1 p-1 rounded-xl border text-[11px] ${
              isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-100 border-slate-200'
            }`}
          >
            {(
              [
                { id: 'buscador', label: 'YouTube', icon: Search },
                { id: 'cola', label: `Cola (${playlist.length})`, icon: ListMusic },
                { id: 'favoritas', label: `Fav (${favoriteTracks.length})`, icon: Heart },
                { id: 'tv_config', label: 'Modo TV', icon: MonitorPlay },
                { id: 'presets', label: 'Listas', icon: Music },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <div key={t.id} className="inline-flex items-center gap-0.5 flex-1 min-w-0 justify-center">
                  <button
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`py-2 px-1.5 rounded-lg font-medium inline-flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                      active
                        ? isDark
                          ? 'bg-[#182032] text-white'
                          : 'bg-white text-slate-900 shadow-xs'
                        : mutedText
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t.label}</span>
                  </button>
                  <HelpInfoButton helpId={`musica.tab_${t.id}`} size="xs" />
                </div>
              );
            })}
          </div>

          {/* TAB 1: UNLIMITED PAGINATED YOUTUBE SEARCH */}
          {activeTab === 'buscador' && (
            <div
              className={`overflow-hidden ${surfaceClass}`}
              style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
            >
              <div className="p-4 border-b border-slate-200 dark:border-white/10 space-y-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void runYouTubeSearch(ytQuery);
                  }}
                  className="flex gap-2"
                >
                  <div className="relative flex-1">
                    <Search className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`} />
                    <input
                      type="text"
                      value={ytQuery}
                      onChange={(e) => setYtQuery(e.target.value)}
                      placeholder="Buscar en YouTube sin límites o pegar URL..."
                      className={`w-full pl-9 pr-3 py-2 rounded-lg border text-xs focus:border-rose-500 focus:outline-none transition-colors ${
                        isDark
                          ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100 placeholder:text-slate-500'
                          : 'bg-white border-slate-200 text-slate-900'
                      }`}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={ytLoading}
                    className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
                  >
                    {ytLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                    <span>Buscar</span>
                  </button>
                </form>

                {/* Filter modes & Results-per-page */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'Todo' },
                        { id: 'mix', label: 'Mix' },
                        { id: 'hiit', label: 'Workout' },
                        { id: 'live', label: 'En Vivo' },
                      ] as const
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => {
                          setYtFilterMode(mode.id);
                          void runYouTubeSearch(ytQuery, mode.id);
                        }}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                          ytFilterMode === mode.id
                            ? 'bg-rose-600 text-white'
                            : isDark
                            ? 'bg-white/5 text-slate-300 hover:bg-white/10'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>

                  <select
                    value={resultsPerPage}
                    onChange={(e) => {
                      setResultsPerPage(Number(e.target.value));
                      setResultsPage(1);
                    }}
                    aria-label="Resultados por página"
                    className={`px-2 py-1 rounded-md border text-[11px] font-mono ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100' : 'bg-white border-slate-200'
                    }`}
                  >
                    <option value={8}>8 / pág</option>
                    <option value={10}>10 / pág</option>
                    <option value={16}>16 / pág</option>
                    <option value={24}>24 / pág</option>
                  </select>
                </div>

                {/* Quick search presets */}
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_SEARCH_PRESETS.slice(0, 5).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setYtQuery(preset);
                        void runYouTubeSearch(preset);
                      }}
                      className={`px-2 py-1 rounded text-[11px] border cursor-pointer transition-colors ${
                        isDark
                          ? 'border-white/10 text-slate-300 hover:border-rose-500/50'
                          : 'border-slate-200 text-slate-600 hover:border-slate-400'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                {recentQueries.length > 0 && (
                  <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] ${mutedText}`}>
                    <span>Recientes:</span>
                    {recentQueries.slice(0, 4).map((rq) => (
                      <button
                        key={rq}
                        type="button"
                        onClick={() => {
                          setYtQuery(rq);
                          void runYouTubeSearch(rq);
                        }}
                        className="underline decoration-dotted hover:text-rose-500 cursor-pointer"
                      >
                        {rq}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Search Meta Strip */}
              {ytResults.length > 0 && !ytLoading && (
                <div className={`px-4 py-2 border-b border-slate-200 dark:border-white/10 flex items-center justify-between text-[11px] font-mono tabular-nums ${mutedText}`}>
                  <span>
                    Mostrando {(safePage - 1) * resultsPerPage + 1}–{Math.min(safePage * resultsPerPage, ytResults.length)} de {ytResults.length} resultados
                  </span>
                  <span>
                    Pág. {safePage} / {totalPages}
                  </span>
                </div>
              )}

              {/* Search Results List */}
              <div className={`max-h-[480px] overflow-y-auto divide-y ${dividerClass}`}>
                {ytLoading ? (
                  <div className="p-8 text-center space-y-2 text-xs">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-rose-500" />
                    <p className={mutedText}>Cargando catálogo completo de resultados desde YouTube...</p>
                  </div>
                ) : ytError ? (
                  <div className="p-6 text-center space-y-2 text-xs">
                    <p className="text-rose-500 font-medium">{ytError}</p>
                    <button
                      type="button"
                      onClick={() => void runYouTubeSearch(ytQuery)}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
                    >
                      Reintentar búsqueda
                    </button>
                  </div>
                ) : paginatedResults.length === 0 ? (
                  <div className="p-8 text-center space-y-2 text-xs">
                    <Search className={`w-6 h-6 mx-auto ${mutedText}`} />
                    <p className={mutedText}>Busca cualquier tema, artista o mezcla para reproducir al instante.</p>
                  </div>
                ) : (
                  paginatedResults.map((video) => {
                    const isCurrent = currentTrack.youtubeId === video.videoId;
                    const fav = isTrackFavorite({
                      id: video.videoId,
                      ...toMusicTrack(video),
                    });

                    return (
                      <div
                        key={video.videoId}
                        className={`p-3 flex items-start gap-3 transition-colors ${
                          isCurrent
                            ? isDark
                              ? 'bg-rose-500/10'
                              : 'bg-rose-50/70'
                            : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.02]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => playExternalTrack(toMusicTrack(video), true)}
                          className="relative w-28 aspect-video rounded-lg overflow-hidden bg-black shrink-0 cursor-pointer"
                        >
                          <img
                            src={video.thumbnailUrl}
                            alt={video.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 text-white text-[10px] font-mono tabular-nums">
                            {video.durationText}
                          </span>
                        </button>

                        <div className="flex-1 min-w-0 space-y-1">
                          <button
                            type="button"
                            onClick={() => playExternalTrack(toMusicTrack(video), true)}
                            className="text-left text-xs font-semibold line-clamp-2 hover:text-rose-500 cursor-pointer"
                          >
                            {video.title}
                          </button>

                          <p className={`text-[11px] truncate ${mutedText}`}>
                            {video.channelTitle}
                            {video.viewCountText ? ` · ${video.viewCountText}` : ''}
                            {video.publishedTimeText ? ` · ${video.publishedTimeText}` : ''}
                          </p>

                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => playExternalTrack(toMusicTrack(video), true)}
                              className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 transition-colors text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Play className="w-3 h-3" />
                              <span>{isCurrent ? 'Reproduciendo' : 'Reproducir'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                playNextInQueue(toMusicTrack(video));
                                showNotice(`"${video.title}" sonará a continuación.`);
                              }}
                              title="Reproducir siguiente en la cola"
                              className={`px-2 py-1 rounded border text-[11px] inline-flex items-center gap-1 cursor-pointer ${
                                isDark
                                  ? 'border-white/15 hover:bg-white/5 text-slate-200'
                                  : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <ListPlus className="w-3 h-3" />
                              <span>Siguiente</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                appendTrackToQueue(toMusicTrack(video));
                                showNotice(`"${video.title}" agregado al final de la cola.`);
                              }}
                              title="Agregar al final de la cola"
                              className={`px-2 py-1 rounded border text-[11px] inline-flex items-center gap-1 cursor-pointer ${
                                isDark
                                  ? 'border-white/15 hover:bg-white/5 text-slate-200'
                                  : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <Plus className="w-3 h-3" />
                              <span>Cola</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                toggleFavoriteTrack({
                                  id: `fav_${video.videoId}`,
                                  ...toMusicTrack(video),
                                })
                              }
                              title={fav ? 'Quitar de favoritas' : 'Agregar a favoritas'}
                              className={`p-1 rounded border cursor-pointer transition-colors ${
                                fav
                                  ? 'border-rose-500 text-rose-500 bg-rose-500/10'
                                  : isDark
                                  ? 'border-white/15 text-slate-400 hover:text-white'
                                  : 'border-slate-200 text-slate-500 hover:text-slate-900'
                              }`}
                            >
                              <Heart className={`w-3 h-3 ${fav ? 'fill-rose-500' : ''}`} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* PAGINATION BAR (Atrás | 1 2 3 ... | Siguiente | Cargar más desde YouTube) */}
              {ytResults.length > 0 && (
                <div className="p-3 border-t border-slate-200 dark:border-white/10 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setResultsPage((p) => Math.max(1, p - 1))}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                        isDark ? 'border-white/15 hover:bg-white/5' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Atrás</span>
                    </button>

                    <div className="flex flex-wrap items-center gap-1">
                      {pageNumbers.map((p, idx) =>
                        p === 'dots' ? (
                          <span key={`dots_${idx}`} className={`px-1.5 text-xs ${mutedText}`}>
                            …
                          </span>
                        ) : (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setResultsPage(p)}
                            className={`min-w-[28px] h-7 px-2 rounded-md text-xs font-mono tabular-nums cursor-pointer transition-colors ${
                              p === safePage
                                ? 'bg-rose-600 text-white font-semibold'
                                : isDark
                                ? 'bg-white/5 text-slate-300 hover:bg-white/10'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {p}
                          </button>
                        )
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setResultsPage((p) => Math.min(totalPages, p + 1))}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                        isDark ? 'border-white/15 hover:bg-white/5' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span>Siguiente</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {ytNextContinuation && (
                    <button
                      type="button"
                      disabled={ytLoadingMore}
                      onClick={() => void loadMoreFromYouTube()}
                      className={`w-full py-1.5 px-3 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        isDark
                          ? 'border-white/15 hover:bg-white/5 text-slate-200'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      {ytLoadingMore ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                      <span>Cargar más páginas desde YouTube ({ytResults.length} cargados)</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: QUEUE & MANUAL URL */}
          {activeTab === 'cola' && (
            <div className="space-y-4">
              <div
                className={`overflow-hidden ${surfaceClass}`}
                style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
              >
                <div className="p-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold">Cola de Reproducción Activa</h3>
                    <p className={`text-[11px] ${mutedText}`}>
                      {playlist.length} pistas · Guardado automático
                    </p>
                  </div>
                  {playlist.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        clearPlaylistQueue();
                        showNotice('Cola limpiada (se mantuvo la pista actual).');
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer ${
                        isDark ? 'border-white/15 hover:bg-white/5 text-slate-300' : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                      }`}
                    >
                      Limpiar cola
                    </button>
                  )}
                </div>

                <div className={`max-h-[360px] overflow-y-auto divide-y ${dividerClass}`}>
                  {playlist.map((trk, idx) => {
                    const isCurrent = trk.id === currentTrack.id;
                    return (
                      <div
                        key={trk.id}
                        className={`p-3 flex items-center justify-between gap-2 text-xs ${
                          isCurrent
                            ? isDark
                              ? 'bg-rose-500/10'
                              : 'bg-rose-50/70'
                            : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.02]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => selectTrack(trk.id)}
                          className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <span className="w-5 text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                            {isCurrent && musicPlaying ? '▶' : `${idx + 1}.`}
                          </span>
                          {trk.thumbnailUrl ? (
                            <img
                              src={trk.thumbnailUrl}
                              alt={trk.title}
                              referrerPolicy="no-referrer"
                              className="w-11 h-7 rounded object-cover shrink-0 bg-black"
                            />
                          ) : (
                            <div className="w-11 h-7 rounded bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
                              <Music className="w-3.5 h-3.5" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold truncate">{trk.title}</p>
                            <p className={`text-[11px] truncate ${mutedText}`}>
                              {trk.artist} · {trk.youtubeId ? 'YouTube' : `${trk.bpm} BPM`}
                            </p>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => movePlaylistTrack(trk.id, 'up')}
                            disabled={idx === 0}
                            title="Subir en cola"
                            className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => movePlaylistTrack(trk.id, 'down')}
                            disabled={idx === playlist.length - 1}
                            title="Bajar en cola"
                            className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removePlaylistTrack(trk.id)}
                            disabled={playlist.length <= 1}
                            title="Quitar de la cola"
                            className="p-1 rounded hover:bg-rose-500/15 text-slate-400 hover:text-rose-500 disabled:opacity-30 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div
                className={`p-4 space-y-3 ${surfaceClass}`}
                style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
              >
                <h3 className="text-sm font-semibold">Pegar Enlace Directo de YouTube</h3>
                <input
                  type="text"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="Nombre personalizado (opcional)"
                  className={`w-full px-3 py-2 rounded-lg border text-xs focus:border-rose-500 focus:outline-none transition-colors ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100' : 'bg-white border-slate-200'
                  }`}
                />
                <input
                  type="text"
                  value={manualUrl}
                  onChange={(e) => setManualUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... o ID del video"
                  className={`w-full px-3 py-2 rounded-lg border text-xs focus:border-rose-500 focus:outline-none transition-colors ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100' : 'bg-white border-slate-200'
                  }`}
                />
                <button
                  type="button"
                  disabled={!manualUrl.trim()}
                  onClick={() => {
                    addPlaylistTrack(manualTitle, manualUrl);
                    setManualTitle('');
                    setManualUrl('');
                    showNotice('Video agregado y en reproducción.');
                  }}
                  className="w-full py-2 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors disabled:bg-slate-600 text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="w-4 h-4" />
                  <span>Cargar y Reproducir</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: FAVORITAS */}
          {activeTab === 'favoritas' && (
            <div
              className={`overflow-hidden ${surfaceClass}`}
              style={{ '--neon-accent': '#735EC2' } as React.CSSProperties}
            >
              <div className="p-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold">Pistas y Videos Favoritos</h3>
                  <p className={`text-[11px] ${mutedText}`}>
                    Acceso rápido a tus canciones y mezclas guardadas
                  </p>
                </div>
                {favoriteTracks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      replacePlaylist(favoriteTracks, true);
                      showNotice('Reproduciendo todas las pistas favoritas.');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    <span>Reproducir todo</span>
                  </button>
                )}
              </div>

              {favoriteTracks.length === 0 ? (
                <div className="p-8 text-center space-y-2 text-xs">
                  <Heart className={`w-7 h-7 mx-auto ${mutedText}`} />
                  <p className="font-medium">Todavía no guardaste pistas favoritas</p>
                  <p className={mutedText}>
                    Presiona el ícono de corazón en el reproductor o en cualquier resultado de YouTube.
                  </p>
                </div>
              ) : (
                <div className={`max-h-[480px] overflow-y-auto divide-y ${dividerClass}`}>
                  {favoriteTracks.map((fav) => (
                    <div key={fav.id} className="p-3 flex items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => playExternalTrack(fav, true)}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        {fav.thumbnailUrl ? (
                          <img
                            src={fav.thumbnailUrl}
                            alt={fav.title}
                            referrerPolicy="no-referrer"
                            className="w-12 h-8 rounded object-cover shrink-0 bg-black"
                          />
                        ) : (
                          <div className="w-12 h-8 rounded bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
                            <Music className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{fav.title}</p>
                          <p className={`text-[11px] truncate ${mutedText}`}>{fav.artist}</p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => playExternalTrack(fav, true)}
                          className="p-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white cursor-pointer"
                          title="Reproducir"
                        >
                          <Play className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFavoriteTrack(fav)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          title="Quitar de favoritas"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: GYM TV MODE CONFIGURATOR */}
          {activeTab === 'tv_config' && (
            <div
              className={`p-5 space-y-4 ${surfaceClass}`}
              style={{ '--neon-accent': '#2B8499' } as React.CSSProperties}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold">Configuración Pantalla TV de Sala</h3>
                  <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                    El Modo TV continúa la reproducción exacta sin reiniciar la canción.
                  </p>
                </div>
                <Tv className="w-5 h-5 text-rose-500" />
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-medium mb-1">Diseño de Pantalla TV</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'split_hiit', label: 'HIIT + Video' },
                        { id: 'wod_board', label: 'Pizarra WOD' },
                        { id: 'video_focus', label: 'Video Full' },
                      ] as const
                    ).map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setTvConfig((prev) => ({ ...prev, layout: l.id }))}
                        className={`py-2 px-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                          tvConfig.layout === l.id
                            ? 'bg-rose-600 border-rose-500 text-white'
                            : isDark
                            ? 'border-white/10 hover:bg-white/5'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block font-medium mb-1">Trabajo (seg)</label>
                    <input
                      type="number"
                      min={10}
                      max={300}
                      value={workDraft}
                      onChange={(e) => setWorkDraft(Number(e.target.value))}
                      className={`w-full px-2.5 py-1.5 rounded-lg border font-mono tabular-nums ${
                        isDark ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100' : 'bg-white border-slate-200'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Pausa (seg)</label>
                    <input
                      type="number"
                      min={5}
                      max={180}
                      value={restDraft}
                      onChange={(e) => setRestDraft(Number(e.target.value))}
                      className={`w-full px-2.5 py-1.5 rounded-lg border font-mono tabular-nums ${
                        isDark ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100' : 'bg-white border-slate-200'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Rondas</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={roundsDraft}
                      onChange={(e) => setRoundsDraft(Number(e.target.value))}
                      className={`w-full px-2.5 py-1.5 rounded-lg border font-mono tabular-nums ${
                        isDark ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100' : 'bg-white border-slate-200'
                      }`}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setHiitConfig(workDraft, restDraft, roundsDraft);
                    showNotice(`Timer HIIT actualizado: ${workDraft}s / ${restDraft}s x ${roundsDraft} rondas.`);
                  }}
                  className={`w-full py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                    isDark ? 'border-white/15 hover:bg-white/5' : 'border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  Aplicar Intervalos HIIT al Modo TV
                </button>

                <div>
                  <label className="block font-medium mb-1">Título Pizarra WOD / Rutina</label>
                  <input
                    type="text"
                    value={tvConfig.wodTitle}
                    onChange={(e) => setTvConfig((prev) => ({ ...prev, wodTitle: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-lg border focus:border-rose-500 focus:outline-none transition-colors ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100' : 'bg-white border-slate-200'
                    }`}
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1">Estaciones / Ejercicios visibles en TV</label>
                  <textarea
                    rows={2}
                    value={tvConfig.wodLines}
                    onChange={(e) => setTvConfig((prev) => ({ ...prev, wodLines: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-lg border focus:border-rose-500 focus:outline-none transition-colors ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100' : 'bg-white border-slate-200'
                    }`}
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1">Cinta de Avisos Institucionales</label>
                  <input
                    type="text"
                    value={tvConfig.tickerText}
                    onChange={(e) => setTvConfig((prev) => ({ ...prev, tickerText: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-lg border focus:border-rose-500 focus:outline-none transition-colors ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100' : 'bg-white border-slate-200'
                    }`}
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tvConfig.showClock}
                      onChange={(e) => setTvConfig((prev) => ({ ...prev, showClock: e.target.checked }))}
                      className="accent-rose-500"
                    />
                    <span>Mostrar reloj en pantalla</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tvConfig.showNextTrack}
                      onChange={(e) => setTvConfig((prev) => ({ ...prev, showNextTrack: e.target.checked }))}
                      className="accent-rose-500"
                    />
                    <span>Mostrar siguiente pista</span>
                  </label>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setGymTvModalOpen(true)}
                className="w-full py-2.5 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Tv className="w-4 h-4" />
                <span>Abrir Pantalla TV Sin Interrupción</span>
              </button>

              <div className="pt-2 border-t border-white/[0.08] space-y-4">
                <GymTvQrAttendanceCard
                  institutionId={activeInstitution.id}
                  institutionCode={activeInstitution.code}
                  onOpenPortal={() =>
                    window.dispatchEvent(
                      new CustomEvent('sportpro-open-qr-attendance', {
                        detail: {
                          institutionId: activeInstitution.id,
                          code: activeInstitution.code,
                        },
                      })
                    )
                  }
                />
                <GymTvSchedulePanel institutionId={activeInstitution.id} />
              </div>
            </div>
          )}

          {/* TAB 5: SAVED PLAYLISTS & PRESETS */}
          {activeTab === 'presets' && (
            <div className="space-y-4">
              <form
                onSubmit={handleSaveCurrentAsPreset}
                className={`p-4 space-y-3 ${surfaceClass}`}
                style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
              >
                <h3 className="text-sm font-semibold">Guardar Cola Actual como Playlist</h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customPresetName}
                    onChange={(e) => setCustomPresetName(e.target.value)}
                    placeholder="Ej. Entreno Tarde Sub-20"
                    className={`flex-1 px-3 py-2 rounded-lg border text-xs focus:border-rose-500 focus:outline-none transition-colors ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100' : 'bg-white border-slate-200'
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={!customPresetName.trim()}
                    className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors disabled:bg-slate-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Guardar</span>
                  </button>
                </div>
                <MediaAttachmentUploader
                  compact
                  isDark={isDark}
                  label="Portada Foto, Video o GIF para la playlist"
                  attachments={presetMedia}
                  onChange={setPresetMedia}
                />
              </form>

              <div
                className={`divide-y ${dividerClass} ${surfaceClass}`}
                style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
              >
                {savedPresets.map((preset) => (
                  <div key={preset.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0 space-y-1">
                      <p className="font-semibold truncate">{preset.name}</p>
                      <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                        {preset.description} · {preset.tracks.length} pistas
                      </p>
                      <MediaAttachmentGallery entityId={preset.id} compact />
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleLoadPreset(preset)}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        <span>Cargar</span>
                      </button>
                      {!preset.id.startsWith('preset_') && (
                        <button
                          type="button"
                          onClick={() => setSavedPresets((prev) => prev.filter((p) => p.id !== preset.id))}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                          title="Eliminar playlist"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <Stage10CapabilityWorkbench
        lockedCapabilityCodes={['AX-10-023', 'AX-10-035', 'AX-10-042', 'AX-10-043', 'AX-10-044']}
        showAuditMatrix={false}
        compactMode={true}
        title="Playlists de Ciclismo Indoor, Timer de Circuitos, Tramos 8/32 Tiempos y Derechos Musicales"
        subtitle="Sincronización BPM por bloque de pedaleo, música/timer en circuito funcional, conteos coreográficos y control de licencias de audio."
      />

      <Stage13CapabilityWorkbench
        lockedCapabilityCodes={['AX-13-027', 'AX-13-065', 'AX-13-066', 'AX-13-068']}
        showAuditMatrix={false}
        compactMode={true}
        title="Tonalidades Vocales, Guion Técnico de Luz/Sonido, Pistas y Prueba de Sonido"
        subtitle="Control de transposición por pieza vocal, pistas oficiales de ensayo/gala y checklist técnico de sonido e iluminación."
      />
    </div>
  );
};
