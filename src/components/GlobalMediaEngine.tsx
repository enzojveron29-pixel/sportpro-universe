import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Tv } from 'lucide-react';
import { useSportPro } from '../context/SportProContext';
import { startMusicPulseGroove, stopMusicPulseGroove, updateMusicPulseVolume } from '../lib/audio';

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          videoId?: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayerInstance }) => void;
            onStateChange?: (e: { data: number; target: YTPlayerInstance }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  loadVideoById: (videoId: string) => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  setPlaybackRate: (rate: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  destroy: () => void;
}

interface SlotBox {
  mode: 'studio' | 'tv' | 'pip' | 'hidden';
  top: number;
  left: number;
  width: number;
  height: number;
  clipTop: number;
  isFs?: boolean;
}

export const GlobalMediaEngine: React.FC = () => {
  const {
    activeModuleId,
    gymTvModalOpen,
    setGymTvModalOpen,
    currentTrack,
    musicPlaying,
    musicVolume,
    musicMuted,
    musicPlaybackRate,
    musicProgressSec,
    musicSeekRequest,
    musicPipMinimized,
    setMusicPipMinimized,
    setMusicPlayingState,
    setMusicTimeSnapshot,
    nextTrack,
    navigateTo,
  } = useSportPro();

  const ytHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytReadyRef = useRef(false);
  const loadedVideoIdRef = useRef<string | null>(null);

  const nextTrackRef = useRef(nextTrack);
  useEffect(() => {
    nextTrackRef.current = nextTrack;
  }, [nextTrack]);

  const musicPlayingRef = useRef(musicPlaying);
  useEffect(() => {
    musicPlayingRef.current = musicPlaying;
  }, [musicPlaying]);

  const musicVolumeRef = useRef(musicVolume);
  useEffect(() => {
    musicVolumeRef.current = musicVolume;
  }, [musicVolume]);

  const musicMutedRef = useRef(musicMuted);
  useEffect(() => {
    musicMutedRef.current = musicMuted;
  }, [musicMuted]);

  const musicRateRef = useRef(musicPlaybackRate);
  useEffect(() => {
    musicRateRef.current = musicPlaybackRate;
  }, [musicPlaybackRate]);

  const [slotBox, setSlotBox] = useState<SlotBox>({
    mode: 'hidden',
    top: 0,
    left: 0,
    width: 1,
    height: 1,
    clipTop: 0,
  });

  // Track exact bounding box of whichever video slot is currently visible
  useEffect(() => {
    const hasVideo = Boolean(currentTrack.youtubeId);
    if (!hasVideo) {
      setSlotBox({ mode: 'hidden', top: 0, left: 0, width: 1, height: 1, clipTop: 0 });
      return;
    }

    const computeBox = () => {
      if (gymTvModalOpen) {
        const tvEl = document.getElementById('sp-tv-video-slot');
        if (tvEl) {
          const r = tvEl.getBoundingClientRect();
          if (r.width > 10 && r.height > 10) {
            setSlotBox({
              mode: 'tv',
              top: r.top,
              left: r.left,
              width: r.width,
              height: r.height,
              clipTop: 0,
            });
            return;
          }
        }
        setSlotBox({ mode: 'hidden', top: 0, left: 0, width: 1, height: 1, clipTop: 0 });
        return;
      }

      if (activeModuleId === 'musica') {
        const studioEl = document.getElementById('sp-studio-video-slot');
        if (studioEl) {
          const r = studioEl.getBoundingClientRect();
          if (r.width > 10 && r.height > 10) {
            const isFsNow = Boolean(document.fullscreenElement);
            const clipTop = r.top < 64 && !isFsNow ? Math.max(0, 64 - r.top) : 0;
            setSlotBox({
              mode: 'studio',
              top: r.top,
              left: r.left,
              width: r.width,
              height: r.height,
              clipTop,
              isFs: isFsNow,
            });
            return;
          }
        }
      }

      // On any other page while playing: show sleek floating PiP unless minimized
      if (musicPlaying && !musicPipMinimized) {
        const w = window.innerWidth < 640 ? 220 : 288;
        const h = Math.round((w * 9) / 16);
        setSlotBox({
          mode: 'pip',
          top: window.innerHeight - h - 68,
          left: window.innerWidth - w - 16,
          width: w,
          height: h,
          clipTop: 0,
        });
        return;
      }

      setSlotBox({ mode: 'hidden', top: 0, left: 0, width: 1, height: 1, clipTop: 0 });
    };

    computeBox();
    const interval = window.setInterval(computeBox, 120);
    window.addEventListener('resize', computeBox);
    window.addEventListener('scroll', computeBox, true);
    document.addEventListener('fullscreenchange', computeBox);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('resize', computeBox);
      window.removeEventListener('scroll', computeBox, true);
      document.removeEventListener('fullscreenchange', computeBox);
    };
  }, [activeModuleId, gymTvModalOpen, currentTrack.youtubeId, musicPlaying, musicPipMinimized]);

  // Mount & manage single persistent YT.Player
  useEffect(() => {
    if (!currentTrack.youtubeId) {
      loadedVideoIdRef.current = null;
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // Ignore
        }
        ytPlayerRef.current = null;
        ytReadyRef.current = false;
      }
      return;
    }

    const videoId = currentTrack.youtubeId;
    let cancelled = false;

    const mountOrLoadPlayer = () => {
      if (cancelled || !ytHostRef.current || !window.YT?.Player) return;

      if (ytPlayerRef.current && ytReadyRef.current) {
        if (loadedVideoIdRef.current !== videoId) {
          loadedVideoIdRef.current = videoId;
          try {
            ytPlayerRef.current.loadVideoById(videoId);
            ytPlayerRef.current.setVolume(musicVolumeRef.current);
            if (musicMutedRef.current) ytPlayerRef.current.mute();
            else ytPlayerRef.current.unMute();
            ytPlayerRef.current.setPlaybackRate(musicRateRef.current);
            if (!musicPlayingRef.current) ytPlayerRef.current.pauseVideo();
          } catch {
            // Ignore
          }
        }
        return;
      }

      ytHostRef.current.innerHTML = '';
      const targetDiv = document.createElement('div');
      ytHostRef.current.appendChild(targetDiv);
      loadedVideoIdRef.current = videoId;

      ytPlayerRef.current = new window.YT.Player(targetDiv, {
        videoId,
        playerVars: {
          autoplay: musicPlayingRef.current ? 1 : 0,
          controls: 1,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
        },
        events: {
          onReady: (e) => {
            if (cancelled) return;
            ytReadyRef.current = true;
            e.target.setVolume(musicVolumeRef.current);
            if (musicMutedRef.current) e.target.mute();
            else e.target.unMute();
            e.target.setPlaybackRate(musicRateRef.current);
            if (musicPlayingRef.current) e.target.playVideo();
          },
          onStateChange: (e) => {
            if (cancelled) return;
            const states = window.YT?.PlayerState;
            if (!states) return;
            if (e.data === states.ENDED) {
              nextTrackRef.current();
            } else if (e.data === states.PLAYING) {
              setMusicPlayingState(true);
            } else if (e.data === states.PAUSED) {
              setMusicPlayingState(false);
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      mountOrLoadPlayer();
    } else {
      const prevCb = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevCb?.();
        mountOrLoadPlayer();
      };
      if (!document.getElementById('sp-youtube-iframe-api')) {
        const script = document.createElement('script');
        script.id = 'sp-youtube-iframe-api';
        script.src = 'https://www.youtube.com/iframe_api';
        document.body.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTrack.youtubeId]);

  useEffect(() => {
    return () => {
      stopMusicPulseGroove();
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // Ignore
        }
        ytPlayerRef.current = null;
        ytReadyRef.current = false;
      }
    };
  }, []);

  // Sync Play/Pause
  useEffect(() => {
    if (currentTrack.youtubeId) {
      stopMusicPulseGroove();
      if (ytPlayerRef.current && ytReadyRef.current) {
        try {
          if (musicPlaying) ytPlayerRef.current.playVideo();
          else ytPlayerRef.current.pauseVideo();
        } catch {
          // Ignore
        }
      }
      return;
    }

    if (musicPlaying) {
      updateMusicPulseVolume(musicVolume, musicMuted);
      startMusicPulseGroove(currentTrack.bpm);
    } else {
      stopMusicPulseGroove();
    }
  }, [musicPlaying, currentTrack.youtubeId, currentTrack.bpm, musicVolume, musicMuted]);

  // Sync Volume & Mute
  useEffect(() => {
    updateMusicPulseVolume(musicVolume, musicMuted);
    if (ytPlayerRef.current && ytReadyRef.current) {
      try {
        ytPlayerRef.current.setVolume(musicVolume);
        if (musicMuted) ytPlayerRef.current.mute();
        else ytPlayerRef.current.unMute();
      } catch {
        // Ignore
      }
    }
  }, [musicVolume, musicMuted]);

  // Sync Playback Rate
  useEffect(() => {
    if (ytPlayerRef.current && ytReadyRef.current) {
      try {
        ytPlayerRef.current.setPlaybackRate(musicPlaybackRate);
      } catch {
        // Ignore
      }
    }
  }, [musicPlaybackRate]);

  // Sync Seek
  useEffect(() => {
    if (!musicSeekRequest) return;
    if (currentTrack.youtubeId && ytPlayerRef.current && ytReadyRef.current) {
      try {
        ytPlayerRef.current.seekTo(musicSeekRequest.seconds, true);
      } catch {
        // Ignore
      }
    }
  }, [musicSeekRequest, currentTrack.youtubeId]);

  // Live Time Snapshot Poller
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (currentTrack.youtubeId && ytPlayerRef.current && ytReadyRef.current) {
        try {
          const cur = ytPlayerRef.current.getCurrentTime();
          const dur = ytPlayerRef.current.getDuration();
          if (Number.isFinite(cur)) {
            setMusicTimeSnapshot(cur, Number.isFinite(dur) && dur > 0 ? dur : currentTrack.durationSec);
          }
        } catch {
          // Ignore
        }
      } else if (!currentTrack.youtubeId && musicPlaying) {
        const nextSec = musicProgressSec + 1;
        const dur = currentTrack.durationSec || 215;
        if (nextSec >= dur) {
          nextTrackRef.current();
        } else {
          setMusicTimeSnapshot(nextSec, dur);
        }
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [currentTrack.youtubeId, currentTrack.durationSec, musicPlaying, musicProgressSec, setMusicTimeSnapshot]);

  if (!currentTrack.youtubeId) return null;

  const isVisible = slotBox.mode !== 'hidden';
  const zIndex =
    slotBox.mode === 'tv' || slotBox.isFs
      ? 60
      : slotBox.mode === 'pip'
      ? 35
      : slotBox.mode === 'studio'
      ? 20
      : -1;

  return (
    <>
      <div
        style={{
          position: 'fixed',
          top: slotBox.top,
          left: slotBox.left,
          width: slotBox.width,
          height: slotBox.height,
          zIndex,
          opacity: isVisible ? 1 : 0,
          pointerEvents: isVisible ? 'auto' : 'none',
          clipPath: slotBox.clipTop > 0 ? `inset(${slotBox.clipTop}px 0px 0px 0px)` : undefined,
          borderRadius: slotBox.mode === 'pip' ? 12 : 12,
          overflow: 'hidden',
        }}
        className={slotBox.mode === 'pip' ? 'shadow-2xl border border-white/15 bg-black' : 'bg-black'}
      >
        <div ref={ytHostRef} className="w-full h-full [&>iframe]:w-full [&>iframe]:h-full" />
      </div>

      {/* Floating PiP quick toolbar */}
      {slotBox.mode === 'pip' && (
        <div
          style={{
            position: 'fixed',
            top: slotBox.top - 30,
            left: slotBox.left,
            width: slotBox.width,
            zIndex: 36,
          }}
          className="flex items-center justify-between px-2.5 py-1 rounded-t-lg bg-slate-900/95 border border-b-0 border-white/15 text-[11px] text-white"
        >
          <span className="truncate font-medium pr-2">{currentTrack.title}</span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setGymTvModalOpen(true)}
              title="Abrir Modo TV"
              className="p-1 rounded hover:bg-white/10 cursor-pointer"
            >
              <Tv className="w-3 h-3 text-rose-500" />
            </button>
            <button
              type="button"
              onClick={() => navigateTo('musica')}
              title="Volver al Estudio"
              className="p-1 rounded hover:bg-white/10 cursor-pointer"
            >
              <Maximize2 className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => setMusicPipMinimized(true)}
              title="Minimizar video (seguir escuchando)"
              className="p-1 rounded hover:bg-white/10 cursor-pointer"
            >
              <Minimize2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
