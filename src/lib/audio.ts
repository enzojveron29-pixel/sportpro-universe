// Real-time Web Audio API Synthesizer for Emergency Sirens, 110 BPM CPR Metronome & Responder Alerts

let audioCtx: AudioContext | null = null;
let sirenTimer: number | null = null;
let metronomeTimer: number | null = null;

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

export function startEmergencySiren(): void {
  stopEmergencySiren();
  const ctx = ensureAudioContext();
  if (!ctx) return;

  const pulse = () => {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const now = ctx.currentTime;
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.linearRampToValueAtTime(920, now + 0.32);
      osc.frequency.linearRampToValueAtTime(620, now + 0.65);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.14, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.7);
    } catch {
      // Ignore autoplay lock before user gesture
    }
  };

  pulse();
  sirenTimer = window.setInterval(pulse, 950);
}

export function stopEmergencySiren(): void {
  if (sirenTimer !== null) {
    window.clearInterval(sirenTimer);
    sirenTimer = null;
  }
}

export function startCprMetronome(bpm = 110): void {
  stopCprMetronome();
  const ctx = ensureAudioContext();
  if (!ctx) return;

  const intervalMs = Math.round((60 / bpm) * 1000);
  const tick = () => {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1180, now);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } catch {
      // Ignore
    }
  };

  tick();
  metronomeTimer = window.setInterval(tick, intervalMs);
}

export function stopCprMetronome(): void {
  if (metronomeTimer !== null) {
    window.clearInterval(metronomeTimer);
    metronomeTimer = null;
  }
}

export function playResponderPing(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.setValueAtTime(880, now + 0.11);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.36);
  } catch {
    // Ignore
  }
}

let musicPulseTimer: number | null = null;
let musicPulseVolume = 0.25;

export function updateMusicPulseVolume(volume0to100: number, muted: boolean): void {
  musicPulseVolume = muted ? 0 : Math.max(0, Math.min(1, volume0to100 / 100)) * 0.22;
}

export function startMusicPulseGroove(bpm = 124): void {
  stopMusicPulseGroove();
  const ctx = ensureAudioContext();
  if (!ctx) return;

  let step = 0;
  const intervalMs = Math.max(180, Math.round((60 / Math.max(60, bpm)) * 1000));

  const trigger = () => {
    if (musicPulseVolume <= 0.001) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const isDownbeat = step % 4 === 0;
      osc.type = isDownbeat ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(isDownbeat ? 110 : 220, now);
      if (isDownbeat) {
        osc.frequency.exponentialRampToValueAtTime(52, now + 0.14);
      }
      gain.gain.setValueAtTime(isDownbeat ? musicPulseVolume : musicPulseVolume * 0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
      step += 1;
    } catch {
      // Ignore autoplay lock
    }
  };

  trigger();
  musicPulseTimer = window.setInterval(trigger, intervalMs);
}

export function stopMusicPulseGroove(): void {
  if (musicPulseTimer !== null) {
    window.clearInterval(musicPulseTimer);
    musicPulseTimer = null;
  }
}

export function playNotificationChime(
  level: 'info' | 'warning' | 'critical' = 'info',
  volume0to100 = 45
): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  const vol = Math.max(0.01, Math.min(1, volume0to100 / 100)) * 0.14;
  try {
    const now = ctx.currentTime;
    const notes =
      level === 'critical'
        ? [880, 1174.66, 880]
        : level === 'warning'
        ? [659.25, 880]
        : [587.33, 783.99];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.095;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = level === 'critical' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(vol, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  } catch {
    // Ignore autoplay restrictions prior to user gesture
  }
}

function strikeBoxingBell(ctx: AudioContext, startTime: number, masterVolume = 0.85): void {
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-6, startTime);
  compressor.knee.setValueAtTime(6, startTime);
  compressor.ratio.setValueAtTime(10, startTime);
  compressor.attack.setValueAtTime(0.002, startTime);
  compressor.release.setValueAtTime(0.18, startTime);
  compressor.connect(ctx.destination);

  const strikeGain = ctx.createGain();
  strikeGain.gain.setValueAtTime(masterVolume, startTime);
  strikeGain.connect(compressor);

  // Brass boxing ring bell inharmonic metallic partials
  const baseHz = 830;
  const partials: Array<{ ratio: number; amp: number; decay: number; type: OscillatorType }> = [
    { ratio: 1.0, amp: 0.42, decay: 2.35, type: 'sine' },
    { ratio: 1.505, amp: 0.22, decay: 1.9, type: 'triangle' },
    { ratio: 2.0, amp: 0.34, decay: 1.75, type: 'sine' },
    { ratio: 2.756, amp: 0.28, decay: 1.4, type: 'sine' },
    { ratio: 3.412, amp: 0.21, decay: 1.05, type: 'triangle' },
    { ratio: 4.18, amp: 0.16, decay: 0.82, type: 'sine' },
    { ratio: 5.105, amp: 0.11, decay: 0.55, type: 'sine' },
  ];

  for (const p of partials) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = p.type;
    osc.frequency.setValueAtTime(baseHz * p.ratio, startTime);
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(p.amp, startTime + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, startTime + p.decay);
    osc.connect(g);
    g.connect(strikeGain);
    osc.start(startTime);
    osc.stop(startTime + p.decay + 0.05);
  }

  // Crisp metallic hammer impact transient
  const noiseLen = Math.floor(ctx.sampleRate * 0.025);
  const buffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < noiseLen; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (noiseLen * 0.25));
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(3200, startTime);
  filter.Q.setValueAtTime(2.5, startTime);
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.65, startTime);
  nGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.024);
  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(strikeGain);
  noise.start(startTime);
}

const START_BELL_URL = '/assets/aistudio/bell-in-the-boxing-ring__1__a22a707e.mp3';
const FINISH_BELL_URL = '/assets/aistudio/bell-in-the-boxing-ring_dfaf0df1.mp3';
let startBellAudio: HTMLAudioElement | null = null;
let finishBellAudio: HTMLAudioElement | null = null;

function ensureStartBellAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (!startBellAudio) {
    startBellAudio = new Audio(START_BELL_URL);
    startBellAudio.preload = 'auto';
  }
  return startBellAudio;
}

function ensureFinishBellAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (!finishBellAudio) {
    finishBellAudio = new Audio(FINISH_BELL_URL);
    finishBellAudio.preload = 'auto';
  }
  return finishBellAudio;
}

function playSynthesizedBoxingBellStart(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  try {
    strikeBoxingBell(ctx, ctx.currentTime + 0.01, 0.92);
  } catch {
    // Ignore autoplay restriction prior to user gesture
  }
}

/** Sonido oficial al iniciar entrenamientos, rondas, circuitos y cronómetros */
export function playBoxingBellStart(volume0to1 = 1.0): void {
  ensureFinishBellAudio();
  const audio = ensureStartBellAudio();
  if (!audio) return;
  const vol = Math.max(0, Math.min(1, volume0to1));
  if (vol <= 0.001) return;
  try {
    audio.currentTime = 0;
    audio.volume = vol;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        playSynthesizedBoxingBellStart();
      });
    }
  } catch {
    playSynthesizedBoxingBellStart();
  }
}

function playSynthesizedBoxingBellFinish(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + 0.01;
    strikeBoxingBell(ctx, now, 0.95);
    strikeBoxingBell(ctx, now + 0.34, 0.95);
    strikeBoxingBell(ctx, now + 0.68, 1.0);
  } catch {
    // Ignore autoplay restriction prior to user gesture
  }
}

/** Sonido oficial al finalizar entrenamientos, rondas, circuitos y sesiones */
export function playBoxingBellFinish(volume0to1 = 1.0): void {
  const audio = ensureFinishBellAudio();
  if (!audio) return;
  const vol = Math.max(0, Math.min(1, volume0to1));
  if (vol <= 0.001) return;
  try {
    audio.currentTime = 0;
    audio.volume = vol;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        playSynthesizedBoxingBellFinish();
      });
    }
  } catch {
    playSynthesizedBoxingBellFinish();
  }
}

