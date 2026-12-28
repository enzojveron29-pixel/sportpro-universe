import React, { useEffect, useRef, useState } from 'react';

interface YTPlayer {
  playVideo(): void; pauseVideo(): void; seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number; getPlayerState(): number; setPlaybackRate(rate: number): void;
  setVolume(volume: number): void; mute(): void; unMute(): void; destroy(): void;
}
type YTApi = { Player: new (element: HTMLElement, options: { videoId: string; width: string; height: string;
  playerVars: Record<string, string | number>; events: { onReady: (event: { target: YTPlayer }) => void;
  onStateChange: (event: { data: number }) => void; onError: () => void } }) => YTPlayer };
type YTWindow = Window & { YT?: YTApi; onYouTubeIframeAPIReady?: () => void };
let apiPromise: Promise<YTApi> | undefined;
function loadApi(): Promise<YTApi> {
  const win = window as YTWindow;
  if (win.YT?.Player) return Promise.resolve(win.YT);
  return apiPromise ||= new Promise((resolve, reject) => {
    const previous = win.onYouTubeIframeAPIReady;
    const timer = window.setTimeout(() => { apiPromise = undefined; reject(new Error('YouTube no respondió.')); }, 15000);
    win.onYouTubeIframeAPIReady = () => { window.clearTimeout(timer); previous?.(); if (win.YT?.Player) resolve(win.YT); };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api'; script.async = true;
    script.onerror = () => { window.clearTimeout(timer); apiPromise = undefined; reject(new Error('No se pudo cargar YouTube.')); };
    document.head.appendChild(script);
  });
}

export const VideoLabYouTubePlayer: React.FC<{ videoId: string; time: number; playing: boolean; rate?: number;
  volume?: number; muted?: boolean; onTime?: (time: number) => void; onPlaying?: (playing: boolean) => void }> =
  ({ videoId, time, playing, rate = 1, volume = 0.85, muted = false, onTime, onPlaying }) => {
    const host = useRef<HTMLDivElement>(null);
    const player = useRef<YTPlayer | null>(null);
    const latest = useRef({ time, playing, onTime, onPlaying });
    latest.current = { time, playing, onTime, onPlaying };
    const [ready, setReady] = useState(false);
    const [error, setError] = useState(false);
    useEffect(() => {
      let live = true;
      const container = host.current;
      if (!container) return;
      const mount = document.createElement('div'); container.appendChild(mount);
      setReady(false); setError(false);
      void loadApi().then(api => {
        if (!live) return;
        player.current = new api.Player(mount, { videoId, width: '100%', height: '100%',
          playerVars: { playsinline: 1, origin: window.location.origin, start: Math.floor(latest.current.time) },
          events: {
            onReady: () => { if (live) setReady(true); },
            onStateChange: ({ data }) => { if (!live) return; if (data === 1) latest.current.onPlaying?.(true); else if (data === 2 || data === 0) latest.current.onPlaying?.(false); },
            onError: () => { if (live) { setError(true); latest.current.onPlaying?.(false); } },
          } });
      }).catch(() => { if (live) setError(true); });
      return () => { live = false; player.current?.destroy(); player.current = null; container.replaceChildren(); };
    }, [videoId]);
    useEffect(() => {
      const p = player.current;
      if (!ready || !p) return;
      if (Math.abs(p.getCurrentTime() - time) > (playing ? 0.8 : 0.15)) p.seekTo(time, true);
      const state = p.getPlayerState();
      if (playing && state !== 1 && state !== 3) p.playVideo();
      if (!playing && (state === 1 || state === 3)) p.pauseVideo();
      p.setPlaybackRate(rate); p.setVolume(Math.round(volume * 100));
      if (muted) p.mute(); else p.unMute();
    }, [ready, time, playing, rate, volume, muted]);
    useEffect(() => {
      if (!ready || !playing || !onTime) return;
      const timer = window.setInterval(() => { if (player.current) latest.current.onTime?.(player.current.getCurrentTime()); }, 250);
      return () => window.clearInterval(timer);
    }, [ready, playing, Boolean(onTime)]);
    return <div className="h-full w-full"><div ref={host} className="h-full w-full"/>{error && <p className="p-3 text-xs text-amber-300">No se pudo reproducir este video de YouTube.</p>}</div>;
  };
