import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Crosshair,
  Download,
  FileText,
  Link2,
  Move,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Ruler,
  ScanEye,
  Square,
  Trash2,
  Triangle,
  UserPlus,
  Video,
} from 'lucide-react';
import {
  FieldCalibration,
  PlayerTrackKeyframe,
  PlayerTrackTarget,
  TacticalLinkDistance,
  TrackingIndicatorStyle,
  VideoLabEventClip,
  VideoLabReport,
  VideoLabReportFrame,
  VideoLabTeamSide,
  VideoLabTelestrationStroke,
  VideoLabVideoAsset,
} from '../../../types/videolab';
import {
  TrackingTemplateState,
  captureAnalysisFrame,
  computeTrackMetrics,
  exportAnnotatedVideoWebM,
  extractBoxSignature,
  initTrackingTemplateState,
  snapBoxAtPoint,
  trackBoxInFrame,
} from '../../../lib/playerTrackingAI';
import type { PersonCandidate } from '../../../lib/videoLabPersonDetector';
import { TrackingOverlayMode } from './PlayerTrackingOverlay';
import { drawTacticalBroadcastSimFrame, exportVideoLabReportPDF } from '../../../lib/videolabStorage';
import { formatTimecode } from '../../../lib/videoLabUtils';

const TRACK_COLORS = ['#C83246', '#3B7DDD', '#2E8B6D', '#F59E0B', '#A855F7', '#22D3EE', '#F43F5E'];
const TRACKING_WINDOWS = [
  { seconds: 6, label: '6 segundos' },
  { seconds: 15, label: '15 segundos' },
  { seconds: 30, label: '30 segundos' },
  { seconds: 60, label: '1 minuto' },
  { seconds: 120, label: '2 minutos' },
  { seconds: 300, label: '5 minutos' },
  { seconds: 600, label: '10 minutos' },
];
const formatWindow = (seconds: number) =>
  seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min${seconds % 60 ? ` ${seconds % 60} s` : ''}`;

const INDICATOR_OPTIONS: Array<{ id: TrackingIndicatorStyle; label: string }> = [
  { id: 'circle', label: 'Círculo' },
  { id: 'arrow', label: 'Flecha' },
  { id: 'rect', label: 'Rectángulo' },
  { id: 'silhouette', label: 'Silueta' },
  { id: 'custom_badge', label: 'Identificador' },
  { id: 'jersey', label: 'Dorsal' },
  { id: 'name', label: 'Nombre' },
  { id: 'trail', label: 'Rastro' },
];

interface PlayerTrackingAIPanelProps {
  activeVideo: VideoLabVideoAsset;
  allTracks: PlayerTrackTarget[];
  allLinks: TacticalLinkDistance[];
  calibration: FieldCalibration | undefined;
  clips: VideoLabEventClip[];
  telestrations: VideoLabTelestrationStroke[];
  athletes: Array<{ id: string; fullName: string; jerseyNumber?: string; position?: string; categoryName?: string }>;
  institutionName: string;
  institutionCrestInitials?: string;
  institutionLogoUrl?: string;
  currentTimeSec: number;
  isPlaying: boolean;
  overlayMode: TrackingOverlayMode;
  selectedTrackId: string | null;
  pendingPickedBox: { x: number; y: number; w: number; h: number; isClick: boolean } | null;
  getMediaElements: () => { videoEl: HTMLVideoElement | null; simCanvasEl: HTMLCanvasElement | null };
  capturedFrames: VideoLabReportFrame[];
  onClearPendingBox: () => void;
  onPickDetectedBox: (box: { x: number; y: number; w: number; h: number; isClick: boolean }) => void;
  onSetOverlayMode: (mode: TrackingOverlayMode) => void;
  onSelectTrackId: (id: string | null) => void;
  onSeekTo: (timeSec: number) => void;
  onPausePlayback: () => void;
  onUpsertTrack: (track: PlayerTrackTarget) => void;
  onUpdateTrack: (id: string, patch: Partial<PlayerTrackTarget>) => void;
  onDeleteTrack: (id: string) => void;
  onDeleteAllTracksForVideo: () => void;
  onAddLink: (link: TacticalLinkDistance) => void;
  onDeleteLink: (id: string) => void;
  onUpdateCalibration: (patch: Partial<FieldCalibration>) => void;
  onClearCalibration: () => void;
  onCreateIndividualReport: (rep: Omit<VideoLabReport, 'id' | 'createdAtISO'>) => void;
  onNotify: (msg: string) => void;
}

export const PlayerTrackingAIPanel: React.FC<PlayerTrackingAIPanelProps> = ({
  activeVideo,
  allTracks,
  allLinks,
  calibration,
  clips,
  telestrations,
  athletes,
  institutionName,
  institutionCrestInitials,
  institutionLogoUrl,
  currentTimeSec,
  isPlaying,
  overlayMode,
  selectedTrackId,
  pendingPickedBox,
  getMediaElements,
  capturedFrames,
  onClearPendingBox,
  onPickDetectedBox,
  onSetOverlayMode,
  onSelectTrackId,
  onSeekTo,
  onPausePlayback,
  onUpsertTrack,
  onUpdateTrack,
  onDeleteTrack,
  onDeleteAllTracksForVideo,
  onAddLink,
  onDeleteLink,
  onUpdateCalibration,
  onClearCalibration,
  onCreateIndividualReport,
  onNotify,
}) => {
  const cvCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const confirmFormRef = useRef<HTMLDivElement | null>(null);
  const stopFlagRef = useRef(false);
  const detectionGeneration = useRef(0);
  const [detecting, setDetecting] = useState(false);
  const [candidates, setCandidates] = useState<{ time: number; boxes: Array<PersonCandidate & { preview: string }> } | null>(null);
  useEffect(() => {
    setCandidates(null);
    setDetecting(false);
    return () => { detectionGeneration.current++; };
  }, [activeVideo.id]);

  const detectPeople = async () => {
    const video = getMediaElements().videoEl;
    if (!video || video.readyState < 2) {
      onNotify('Abrí un archivo de video compatible para detectar personas.'); return;
    }
    onPausePlayback();
    const generation = ++detectionGeneration.current;
    setDetecting(true); setCandidates(null);
    try {
      const { snapshotForDetection, detectVideoLabPeople } = await import('../../../lib/videoLabPersonDetector');
      const time = video.currentTime;
      const snapshot = snapshotForDetection(video);
      const boxes = await detectVideoLabPeople(snapshot);
      if (generation !== detectionGeneration.current) return;
      const previews = boxes.slice(0, 30).map(box => {
        const crop = document.createElement('canvas');
        crop.width = 72; crop.height = 96;
        const ctx = crop.getContext('2d');
        ctx?.drawImage(snapshot, box.x * snapshot.width / 100, box.y * snapshot.height / 100,
          box.w * snapshot.width / 100, box.h * snapshot.height / 100, 0, 0, 72, 96);
        return { ...box, preview: crop.toDataURL('image/jpeg', 0.7) };
      });
      setCandidates({ time, boxes: previews });
      if (!previews.length) onNotify('No se detectaron personas con suficiente confianza en este fotograma.');
    } catch (error) {
      if (generation === detectionGeneration.current) onNotify(error instanceof Error ? error.message : 'No se pudo ejecutar la detección visual.');
    } finally {
      if (generation === detectionGeneration.current) setDetecting(false);
    }
  };

  useEffect(() => {
    if (pendingPickedBox && confirmFormRef.current) {
      confirmFormRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [pendingPickedBox]);

  const [newAthleteId, setNewAthleteId] = useState('');
  const [newName, setNewName] = useState('');
  const [newJersey, setNewJersey] = useState('');
  const [newTeamSide, setNewTeamSide] = useState<VideoLabTeamSide>('Propio');
  const [newRoleLabel, setNewRoleLabel] = useState('');
  const [newColor, setNewColor] = useState(TRACK_COLORS[0]);
  const [newIndicators, setNewIndicators] = useState<TrackingIndicatorStyle[]>([
    'circle',
    'jersey',
    'name',
    'trail',
  ]);

  const [sampleFps, setSampleFps] = useState(2);
  const [durationWindowSec, setDurationWindowSec] = useState(6);
  const [isTrackingRun, setIsTrackingRun] = useState(false);
  const [runProgressPct, setRunProgressPct] = useState(0);
  const [runStatusText, setRunStatusText] = useState('');

  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [exportPct, setExportPct] = useState(0);

  const [calMeters, setCalMeters] = useState(calibration?.knownMeters || 9.15);
  const [linkSelection, setLinkSelection] = useState<string[]>([]);

  const isYoutube = activeVideo.storageMode === 'youtube' || Boolean(activeVideo.youtubeId);

  const videoTracks = useMemo(
    () => allTracks.filter((t) => t.videoId === activeVideo.id),
    [allTracks, activeVideo.id]
  );

  const videoLinks = useMemo(
    () => allLinks.filter((l) => l.videoId === activeVideo.id),
    [allLinks, activeVideo.id]
  );

  const selectedTrack = useMemo(
    () => videoTracks.find((t) => t.id === selectedTrackId) || videoTracks[0] || null,
    [videoTracks, selectedTrackId]
  );

  const selectedMetrics = useMemo(
    () => (selectedTrack ? computeTrackMetrics(selectedTrack, calibration) : null),
    [selectedTrack, calibration]
  );

  // Clips associated with the selected player across the video & other matches
  const playerClips = useMemo(() => {
    if (!selectedTrack) return { current: [], otherMatches: [] };
    const matchesTrack = (c: VideoLabEventClip) => {
      if (selectedTrack.athleteId && c.playerIds.includes(selectedTrack.athleteId)) return true;
      const needle = selectedTrack.playerName.toLowerCase();
      return needle.length >= 3 && c.players.some((p) => p.toLowerCase().includes(needle));
    };
    const matched = clips.filter(matchesTrack);
    return {
      current: matched.filter((c) => c.videoId === activeVideo.id),
      otherMatches: matched.filter((c) => c.videoId !== activeVideo.id),
    };
  }, [selectedTrack, clips, activeVideo.id]);

  // Historical tracks of the same athlete across other videos
  const athleteHistoryTracks = useMemo(() => {
    if (!selectedTrack || !selectedTrack.athleteId) return [];
    return allTracks.filter(
      (t) => t.athleteId === selectedTrack.athleteId && t.videoId !== activeVideo.id
    );
  }, [allTracks, selectedTrack, activeVideo.id]);

  const getOffscreenCanvas = (): HTMLCanvasElement => {
    if (!cvCanvasRef.current) {
      cvCanvasRef.current = document.createElement('canvas');
    }
    return cvCanvasRef.current;
  };

  const getActiveFrameSource = (): HTMLVideoElement | HTMLCanvasElement | null => {
    const { videoEl, simCanvasEl } = getMediaElements();
    if (videoEl && videoEl.readyState >= 2) return videoEl;
    if (simCanvasEl) return simCanvasEl;
    return null;
  };

  const handleToggleNewIndicator = (ind: TrackingIndicatorStyle) => {
    setNewIndicators((prev) =>
      prev.includes(ind) ? prev.filter((x) => x !== ind) : [...prev, ind]
    );
  };

  const handleConfirmPendingBox = () => {
    if (!pendingPickedBox) return;
    if (isYoutube) {
      onNotify('YouTube no permite leer píxeles por seguridad CORS. Usa un video subido o simulación.');
      onClearPendingBox();
      return;
    }

    const src = getActiveFrameSource();
    if (!src) {
      onNotify('Reproduce o carga un fotograma válido antes de seleccionar al jugador.');
      return;
    }

    const img = captureAnalysisFrame(src, getOffscreenCanvas());
    if (!img) {
      onNotify('No se pudieron extraer píxeles del video (verifica permisos CORS del archivo).');
      return;
    }

    const snapped = pendingPickedBox.isClick
      ? snapBoxAtPoint(img, pendingPickedBox.x, pendingPickedBox.y)
      : {
          x: pendingPickedBox.x,
          y: pendingPickedBox.y,
          w: pendingPickedBox.w,
          h: pendingPickedBox.h,
          signature: extractBoxSignature(
            img,
            pendingPickedBox.x,
            pendingPickedBox.y,
            pendingPickedBox.w,
            pendingPickedBox.h
          ),
        };

    const linkedAth = athletes.find((a) => a.id === newAthleteId);
    const playerName =
      newName.trim() || linkedAth?.fullName || `Jugador ${videoTracks.length + 1}`;
    const jerseyNumber = newJersey.trim() || linkedAth?.jerseyNumber || String(videoTracks.length + 1);
    const now = new Date().toISOString();
    const anchorKf: PlayerTrackKeyframe = {
      timeSec: Number(currentTimeSec.toFixed(2)),
      x: snapped.x,
      y: snapped.y,
      w: snapped.w,
      h: snapped.h,
      confidence: 1,
      source: 'manual_anchor',
    };

    const created: PlayerTrackTarget = {
      id: `trk_ai_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      videoId: activeVideo.id,
      athleteId: linkedAth?.id,
      playerName,
      jerseyNumber,
      teamSide: newTeamSide,
      roleLabel: newRoleLabel.trim() || linkedAth?.position || '',
      color: newColor,
      indicators: newIndicators.length > 0 ? newIndicators : ['circle', 'name'],
      status: 'idle',
      keyframes: [anchorKf],
      signatureHsv: snapped.signature,
      coachNotes: '',
      createdAtISO: now,
      updatedAtISO: now,
    };

    onUpsertTrack(created);
    onSelectTrackId(created.id);
    onClearPendingBox();
    onSetOverlayMode('view');
    setNewColor(TRACK_COLORS[(videoTracks.length + 1) % TRACK_COLORS.length]);
    setNewName('');
    setNewJersey('');
    setNewRoleLabel('');
    onNotify(`Jugador "${playerName}" fijado en ${formatTimecode(currentTimeSec)}. Listo para iniciar seguimiento.`);
  };

  const waitSeek = (v: HTMLVideoElement, t: number): Promise<void> =>
    new Promise((resolve) => {
      if (Math.abs(v.currentTime - t) < 0.025 && v.readyState >= 2) {
        resolve();
        return;
      }
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        v.removeEventListener('seeked', finish);
        resolve();
      };
      v.addEventListener('seeked', finish);
      try {
        v.currentTime = t;
      } catch {
        finish();
        return;
      }
      window.setTimeout(finish, 1200);
    });

  /**
   * Real multi-player frame-by-frame Computer Vision tracking loop.
   * NEVER fakes positions and NEVER marks lost/failed tracks as 'completed'.
   */
  const runTrackingLoop = async (targetIds: string[]) => {
    if (isYoutube) {
      onNotify('YouTube bloquea lectura de píxeles cross-origin. Sube un video MP4/WebM o usa simulación.');
      return;
    }
    const src = getActiveFrameSource();
    if (!src) {
      onNotify('No hay fuente de video activa para procesar fotogramas.');
      return;
    }
    const targets = videoTracks.filter((t) => targetIds.includes(t.id));
    if (targets.length === 0) {
      onNotify('Selecciona primero al menos un jugador en el fotograma.');
      return;
    }

    onPausePlayback();
    stopFlagRef.current = false;
    setIsTrackingRun(true);
    setRunProgressPct(0);
    setRunStatusText('Inicializando firmas visuales HSV y plantillas NCC...');

    const cvCanvas = getOffscreenCanvas();
    const videoEl = src instanceof HTMLVideoElement ? src : null;
    const isSimCanvas = !(src instanceof HTMLVideoElement);
    let startSec = currentTimeSec;
    if (targets.length === 1 && targets[0].keyframes.length > 0) {
      const sortedKfs = [...targets[0].keyframes].sort((a, b) => a.timeSec - b.timeSec);
      const nearest = [...sortedKfs].sort(
        (a, b) => Math.abs(a.timeSec - currentTimeSec) - Math.abs(b.timeSec - currentTimeSec)
      )[0];
      if (nearest && Math.abs(nearest.timeSec - currentTimeSec) > 0.8) {
        startSec = nearest.timeSec;
        onSeekTo(startSec);
      }
    }

    const maxEndSec = Math.min(activeVideo.durationSec || startSec + durationWindowSec, startSec + durationWindowSec);
    const stepSec = 1 / Math.max(0.5, Math.min(8, sampleFps));
    const totalSteps = Math.max(1, Math.floor((maxEndSec - startSec) / stepSec));
    const persistEverySteps = Math.max(1, Math.round(sampleFps * 5));

    if (videoEl) {
      await waitSeek(videoEl, startSec);
    } else if (isSimCanvas) {
      const simCanvas = src as HTMLCanvasElement;
      const sctx = simCanvas.getContext('2d');
      if (sctx) {
        drawTacticalBroadcastSimFrame(
          sctx,
          simCanvas.width,
          simCanvas.height,
          startSec,
          activeVideo.title,
          activeVideo.sportKind
        );
      }
    }

    const baseImg = captureAnalysisFrame(src, cvCanvas);
    if (!baseImg) {
      setIsTrackingRun(false);
      setRunStatusText('');
      onNotify('Error: el video bloquea lectura de píxeles (CORS). Usa un archivo local o subido al servidor.');
      targets.forEach((t) =>
        onUpdateTrack(t.id, {
          status: 'failed',
          lastError: 'Lectura de píxeles bloqueada por seguridad CORS.',
          updatedAtISO: new Date().toISOString(),
        })
      );
      return;
    }

    const trackStates = new Map<
      string,
      {
        template: TrackingTemplateState;
        lastKf: PlayerTrackKeyframe;
        accumulated: PlayerTrackKeyframe[];
        consecutiveMisses: number;
        lost: boolean;
        lostAt?: number;
      }
    >();

    for (const t of targets) {
      const anchor =
        [...t.keyframes].sort((a, b) => Math.abs(a.timeSec - startSec) - Math.abs(b.timeSec - startSec))[0];
      if (!anchor) continue;
      if (targets.length > 1 && Math.abs(anchor.timeSec - startSec) > 1.2) {
        onNotify(`Aviso: #${t.jerseyNumber} ${t.playerName} tiene ancla en ${formatTimecode(anchor.timeSec)} (usa "Solo #${t.jerseyNumber}" para iniciar desde su ancla).`);
      }
      const prior = t.keyframes
        .filter((k) => k.timeSec < anchor.timeSec - 0.05)
        .sort((a, b) => a.timeSec - b.timeSec);
      trackStates.set(t.id, {
        template: initTrackingTemplateState(baseImg, anchor, t.signatureHsv),
        lastKf: anchor,
        accumulated: [...prior, anchor],
        consecutiveMisses: 0,
        lost: false,
      });
      onUpdateTrack(t.id, { status: 'tracking', lostAtTimeSec: undefined, lastError: undefined });
    }

    try {
      for (let i = 1; i <= totalSteps; i += 1) {
        if (stopFlagRef.current) break;
        const tSec = Number(Math.min(maxEndSec, startSec + i * stepSec).toFixed(2));
        if (videoEl) {
          await waitSeek(videoEl, tSec);
          onSeekTo(tSec);
        } else if (isSimCanvas) {
          const simCanvas = src as HTMLCanvasElement;
          const sctx = simCanvas.getContext('2d');
          if (sctx) {
            drawTacticalBroadcastSimFrame(
              sctx,
              simCanvas.width,
              simCanvas.height,
              tSec,
              activeVideo.title,
              activeVideo.sportKind
            );
          }
          onSeekTo(tSec);
          await new Promise((r) => window.requestAnimationFrame(() => r(undefined)));
        }

        const frameImg = captureAnalysisFrame(src, cvCanvas);
        if (!frameImg) continue;

        let anyAlive = false;
        let lastConf = 0;

        for (const [tid, st] of trackStates.entries()) {
          if (st.lost) continue;
          anyAlive = true;
          const match = trackBoxInFrame(frameImg, st.lastKf, st.template);
          st.template = match.nextTemplate;
          lastConf = match.confidence;

          if (!match.found) {
            st.consecutiveMisses += 1;
            if (st.consecutiveMisses >= 4) {
              st.lost = true;
              st.lostAt = tSec;
              onUpdateTrack(tid, {
                status: 'lost',
                lostAtTimeSec: tSec,
                lastError: `Objetivo perdido en ${formatTimecode(tSec)} (confianza ${Math.round(match.confidence * 100)}%).`,
                keyframes: [...st.accumulated],
                updatedAtISO: new Date().toISOString(),
              });
            }
          } else {
            st.consecutiveMisses = 0;
            const kf: PlayerTrackKeyframe = {
              timeSec: tSec,
              x: match.x,
              y: match.y,
              w: match.w,
              h: match.h,
              confidence: match.confidence,
              source: match.reacquired ? 'reacquired' : 'cv_auto',
            };
            st.lastKf = kf;
            st.accumulated.push(kf);
            // Batch full workspace saves during long tracking windows.
            if (i % persistEverySteps === 0 || i === totalSteps) {
              onUpdateTrack(tid, {
                keyframes: [...st.accumulated],
                updatedAtISO: new Date().toISOString(),
              });
            }
          }
        }

        setRunProgressPct(Math.round((i / totalSteps) * 100));
        setRunStatusText(
          `Procesando ${formatTimecode(tSec)} · Confianza: ${Math.round(lastConf * 100)}%`
        );

        // Yield to UI thread every frame so browser never freezes
        await new Promise((r) => window.setTimeout(r, 8));

        if (!anyAlive) break;
      }

      // Persist final honest state (NEVER mark lost tracks as completed)
      const now = new Date().toISOString();
      let lostCount = 0;
      let doneCount = 0;
      for (const [tid, st] of trackStates.entries()) {
        if (st.lost) {
          lostCount += 1;
          onUpdateTrack(tid, {
            status: 'lost',
            lostAtTimeSec: st.lostAt,
            keyframes: st.accumulated,
            updatedAtISO: now,
          });
        } else {
          doneCount += 1;
          onUpdateTrack(tid, {
            status: stopFlagRef.current ? 'paused' : 'completed',
            keyframes: st.accumulated,
            updatedAtISO: now,
          });
        }
      }

      if (stopFlagRef.current) {
        onNotify(`Seguimiento pausado (${doneCount} jugador(es) guardados hasta el último fotograma).`);
      } else if (lostCount > 0) {
        onNotify(`Advertencia: ${lostCount} jugador(es) perdidos por oclusión o desplazamiento brusco. Reselecciona para reanudar.`);
      } else {
        onNotify(`Seguimiento completado para ${doneCount} jugador(es) con visión artificial por fotogramas.`);
      }
    } finally {
      setIsTrackingRun(false);
      setRunStatusText('');
      setRunProgressPct(0);
    }
  };

  const handleExportWebM = async () => {
    const src = getActiveFrameSource();
    if (!src || isYoutube) {
      onNotify('La exportación WebM anotada requiere un video subido o simulación (no YouTube).');
      return;
    }
    setIsExportingVideo(true);
    setExportPct(0);
    try {
      const startSec = currentTimeSec;
      const endSec = Math.min(activeVideo.durationSec || startSec + 6, startSec + 6);
      await exportAnnotatedVideoWebM({
        sourceEl: src,
        startSec,
        endSec,
        tracks: videoTracks,
        links: videoLinks,
        calibration,
        strokes: telestrations.filter((s) => s.videoId === activeVideo.id),
        fileName: `VideoAnalisisPRO_${activeVideo.title}_${Math.round(startSec)}s`,
        onProgress: setExportPct,
      });
      onNotify('Video WebM con anotaciones y seguimiento exportado correctamente.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo exportar el video WebM.');
    } finally {
      setIsExportingVideo(false);
      setExportPct(0);
    }
  };

  const handleExportIndividualPDF = () => {
    if (!selectedTrack || !selectedMetrics) return;
    const rep: VideoLabReport = {
      id: `rep_ind_${Date.now()}`,
      kind: 'jugador',
      title: `Seguimiento Individual — ${selectedTrack.playerName}`,
      subtitle: `${activeVideo.title} · #${selectedTrack.jerseyNumber} · ${activeVideo.dateISO}`,
      videoId: activeVideo.id,
      athleteId: selectedTrack.athleteId,
      summary: `Distancia recorrida: ${
        selectedMetrics.totalDistMeters !== null
          ? `${selectedMetrics.totalDistMeters} m`
          : `${selectedMetrics.totalDistPct}% del encuadre (sin calibrar)`
      }. Velocidad promedio: ${
        selectedMetrics.avgSpeedValue !== null
          ? `${selectedMetrics.avgSpeedValue} ${selectedMetrics.speedUnit}`
          : 'requiere calibración'
      }. Velocidad máxima: ${
        selectedMetrics.maxSpeedValue !== null
          ? `${selectedMetrics.maxSpeedValue} ${selectedMetrics.speedUnit}`
          : 'requiere calibración'
      }. Ocupación por zonas — Defensiva: ${selectedMetrics.zoneShares.defensiva}%, Media: ${
        selectedMetrics.zoneShares.media
      }%, Ofensiva: ${selectedMetrics.zoneShares.ofensiva}%.`,
      conclusions: selectedTrack.coachNotes || 'Sin observaciones registradas por el entrenador.',
      includedClipIds: playerClips.current.map((c) => c.id),
      capturedFrames: capturedFrames.slice(0, 4),
      createdBy: activeVideo.analystName,
      createdAtISO: new Date().toISOString(),
    };
    onCreateIndividualReport(rep);
    exportVideoLabReportPDF(rep, playerClips.current, institutionName, {
      crestDataUrl: institutionLogoUrl,
      crestInitials: institutionCrestInitials,
      teamName: activeVideo.teamName || activeVideo.categoryName,
      playerName: `#${selectedTrack.jerseyNumber} ${selectedTrack.playerName}`,
      matchDate: activeVideo.dateISO,
      trackingSummaryRows: [
        [
          `#${selectedTrack.jerseyNumber} ${selectedTrack.playerName}`,
          selectedTrack.teamSide,
          `${selectedMetrics.keyframeCount} frames`,
          selectedMetrics.totalDistMeters !== null
            ? `${selectedMetrics.totalDistMeters} m`
            : `${selectedMetrics.totalDistPct}% cuadro`,
          selectedMetrics.avgSpeedValue !== null
            ? `${selectedMetrics.avgSpeedValue} ${selectedMetrics.speedUnit}`
            : 'Sin calibrar',
          selectedMetrics.maxSpeedValue !== null
            ? `${selectedMetrics.maxSpeedValue} ${selectedMetrics.speedUnit}`
            : 'Sin calibrar',
          `${Math.round(selectedMetrics.avgConfidence * 100)}%`,
        ],
      ],
    });
    onNotify(`Informe PDF individual de ${selectedTrack.playerName} descargado y guardado.`);
  };

  return (
    <div className="space-y-4">
      {/* HEADER BAR */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <ScanEye className="w-4 h-4 text-[#C83246]" />
            <span>PLAYER TRACKING AI — Visión Artificial por Fotogramas</span>
          </h2>
          <p className="text-xs text-slate-400">
            Seguimiento real HSV + correlación NCC con máscara de césped, reidentificación, calibración en metros y exportación anotada.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            disabled={isExportingVideo || isYoutube}
            onClick={() => void handleExportWebM()}
            className="px-3 py-1.5 rounded-xl bg-[#3B7DDD] hover:bg-[#316BC2] disabled:opacity-40 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Video className="w-3.5 h-3.5" />
            <span>{isExportingVideo ? `Exportando ${exportPct}%` : 'Exportar Video WebM'}</span>
          </button>
          {videoTracks.length > 0 && (
            <button
              type="button"
              onClick={onDeleteAllTracksForVideo}
              className="px-3 py-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Limpiar Pistas</span>
            </button>
          )}
        </div>
      </div>

      {/* Honest YouTube CORS Warning */}
      {isYoutube && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-950/40 p-3 flex items-start gap-2.5 text-xs text-amber-100">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Limitación técnica para enlaces de YouTube</p>
            <p className="text-amber-200/85">
              Los iframes de YouTube impiden leer píxeles por políticas cross-origin del navegador. Para ejecutar PLAYER TRACKING AI real cuadro por cuadro, importa un archivo MP4/WebM en Biblioteca Multimedia o usa un video de simulación táctica.
            </p>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-sky-500/30 bg-[#111722] p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h3 className="font-bold text-white">Detectar personas con IA local</h3>
            <p className="text-slate-400">Pausá el video y detectá candidatos. Elegí uno y asignale su identidad.</p></div>
          <button type="button" disabled={detecting || isYoutube} onClick={() => void detectPeople()}
            className="rounded-lg bg-sky-700 px-3 py-2 font-semibold text-white disabled:opacity-40">
            {detecting ? 'Detectando…' : 'Detectar en fotograma'}
          </button>
        </div>
        {candidates && <div>
          <p className="mb-2 text-slate-400">{candidates.boxes.length} candidatos · {formatTimecode(candidates.time, true)}. Revisá cada recuadro.</p>
          <div className="flex flex-wrap gap-2">
            {candidates.boxes.map((box, index) => <button key={index} type="button"
              className="rounded-lg border border-white/15 p-1 text-white hover:border-sky-400"
              onClick={() => {
                const video = getMediaElements().videoEl;
                if (!video || Math.abs(video.currentTime - candidates.time) > 0.5) {
                  setCandidates(null); onNotify('El fotograma cambió. Volvé a detectar personas.'); return;
                }
                onPausePlayback();
                onPickDetectedBox({ x: box.x + box.w / 2, y: box.y + box.h / 2, w: box.w, h: box.h, isClick: false });
                setCandidates(null);
              }}>
              <img src={box.preview} alt="" className="h-20 w-14 rounded object-cover"/>
              <span>{index + 1} · {Math.round(box.score * 100)}%</span>
            </button>)}
          </div>
        </div>}
      </div>

      {/* Confirm newly picked player box */}
      {pendingPickedBox && (
        <div
          ref={confirmFormRef}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') {
              e.preventDefault();
              handleConfirmPendingBox();
            }
          }}
          className="rounded-2xl border-2 border-cyan-400/75 bg-[#122238] p-4 space-y-3 text-xs shadow-xl"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-white flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#3B7DDD]" />
              <span>Asignar Jugador al Recuadro Seleccionado ({formatTimecode(currentTimeSec)})</span>
            </h3>
            <button
              type="button"
              onClick={onClearPendingBox}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              Cancelar
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <select
              value={newAthleteId}
              onChange={(e) => {
                const id = e.target.value;
                setNewAthleteId(id);
                const ath = athletes.find((a) => a.id === id);
                if (ath) {
                  setNewName(ath.fullName);
                  setNewJersey(ath.jerseyNumber || '');
                  setNewRoleLabel(ath.position || '');
                }
              }}
              className="px-2.5 py-2 rounded-xl bg-[#0B0F17] border border-white/15 text-white"
            >
              <option value="">Vincular deportista del club (opcional)</option>
              {athletes.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.jerseyNumber ? `#${a.jerseyNumber} ` : ''}{a.fullName}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nombre del jugador"
              className="px-2.5 py-2 rounded-xl bg-[#0B0F17] border border-white/15 text-white"
            />
            <input
              type="text"
              value={newJersey}
              onChange={(e) => setNewJersey(e.target.value)}
              placeholder="Dorsal (ej. 10)"
              className="px-2.5 py-2 rounded-xl bg-[#0B0F17] border border-white/15 text-white"
            />
            <select
              value={newTeamSide}
              onChange={(e) => setNewTeamSide(e.target.value as VideoLabTeamSide)}
              className="px-2.5 py-2 rounded-xl bg-[#0B0F17] border border-white/15 text-white"
            >
              <option value="Propio">Equipo Propio</option>
              <option value="Rival">Equipo Rival</option>
              <option value="Neutro">Neutro / Árbitro</option>
            </select>
            <input
              type="text"
              value={newRoleLabel}
              onChange={(e) => setNewRoleLabel(e.target.value)}
              placeholder="Etiqueta / Rol (ej. Extremo)"
              className="px-2.5 py-2 rounded-xl bg-[#0B0F17] border border-white/15 text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">Color:</span>
              {TRACK_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setNewColor(hex)}
                  className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                    newColor === hex ? 'border-white scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {INDICATOR_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleToggleNewIndicator(opt.id)}
                  className={`px-2 py-1 rounded-lg border text-[11px] cursor-pointer ${
                    newIndicators.includes(opt.id)
                      ? 'border-[#3B7DDD] bg-[#3B7DDD]/25 text-white font-semibold'
                      : 'border-white/10 bg-[#0B0F17] text-slate-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleConfirmPendingBox}
              className="ml-auto px-4 py-2 rounded-xl bg-[#C83246] hover:bg-[#B22B3D] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Fijar Jugador</span>
            </button>
          </div>
        </div>
      )}

      {/* MAIN GRID: CONTROLS + MULTI-PLAYER LIST + INDIVIDUAL ANALYTICS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* LEFT: CAPTURE, EXECUTION & CALIBRATION */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-3 text-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              1. Selección & Seguimiento IA
            </h3>

            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
              <span
                className={`px-2 py-0.5 rounded border ${
                  overlayMode === 'select_player'
                    ? 'border-[#C83246] bg-[#C83246]/25 text-white'
                    : 'border-white/10 bg-[#0B0F17] text-slate-400'
                }`}
              >
                1. Marcar jugador
              </span>
              <span className="text-slate-600">→</span>
              <span
                className={`px-2 py-0.5 rounded border ${
                  pendingPickedBox
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                    : 'border-white/10 bg-[#0B0F17] text-slate-400'
                }`}
              >
                2. Fijar datos
              </span>
              <span className="text-slate-600">→</span>
              <span
                className={`px-2 py-0.5 rounded border ${
                  videoTracks.length > 0 && !pendingPickedBox
                    ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                    : 'border-white/10 bg-[#0B0F17] text-slate-400'
                }`}
              >
                3. Iniciar IA
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isYoutube || isTrackingRun}
                onClick={() => {
                  if (isPlaying) onPausePlayback();
                  onSetOverlayMode(overlayMode === 'select_player' ? 'view' : 'select_player');
                }}
                className={`px-3 py-2.5 rounded-xl border font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  overlayMode === 'select_player'
                    ? 'border-[#C83246] bg-[#C83246]/25 text-white'
                    : 'border-white/15 bg-[#0B0F17] text-slate-200 hover:border-[#3B7DDD]'
                } disabled:opacity-40`}
              >
                <Crosshair className="w-4 h-4" />
                <span>{overlayMode === 'select_player' ? 'Cancelar Selección' : 'Seleccionar Jugador'}</span>
              </button>

              <button
                type="button"
                disabled={!selectedTrack || isYoutube || isTrackingRun}
                onClick={() => {
                  if (isPlaying) onPausePlayback();
                  onSetOverlayMode(overlayMode === 'correct_anchor' ? 'view' : 'correct_anchor');
                }}
                className={`px-3 py-2.5 rounded-xl border font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  overlayMode === 'correct_anchor'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                    : 'border-white/15 bg-[#0B0F17] text-slate-200 hover:border-amber-400'
                } disabled:opacity-40`}
              >
                <Move className="w-4 h-4" />
                <span>{overlayMode === 'correct_anchor' ? 'Terminar Ajuste' : 'Corregir Punto'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Muestras por segundo ({sampleFps} fps)</span>
                <input
                  type="range"
                  min={0.5}
                  max={8}
                  step={0.5}
                  value={sampleFps}
                  onChange={(e) => setSampleFps(Number(e.target.value))}
                  className="w-full accent-[#3B7DDD]"
                />
                <span className="text-[10px] text-slate-500">Menos muestras acelera sesiones largas. A esta frecuencia: aprox. {Math.ceil(durationWindowSec * sampleFps).toLocaleString()} fotogramas.</span>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Duración del seguimiento</span>
                <select value={durationWindowSec}
                  onChange={(e) => setDurationWindowSec(Number(e.target.value))}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0F17] px-2 py-2 text-xs text-white">
                  {TRACKING_WINDOWS.map((window) => <option key={window.seconds} value={window.seconds}>{window.label}</option>)}
                </select>
                <span className="text-[10px] text-slate-500">Se detiene al terminar esta ventana o al llegar al final del video.</span>
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              {!isTrackingRun ? (
                <>
                  <button
                    type="button"
                    disabled={videoTracks.length === 0 || isYoutube}
                    onClick={() => void runTrackingLoop(videoTracks.map((t) => t.id))}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-[#C83246] hover:bg-[#B22B3D] disabled:opacity-40 text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    <span>INICIAR SEGUIMIENTO ({videoTracks.length})</span>
                  </button>
                  {selectedTrack && (
                    <button
                      type="button"
                      disabled={isYoutube}
                      onClick={() => void runTrackingLoop([selectedTrack.id])}
                      className="py-2.5 px-3 rounded-xl border border-[#3B7DDD]/60 bg-[#182338] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      title="Reanudar seguimiento solo para el jugador seleccionado"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Solo #{selectedTrack.jerseyNumber}</span>
                    </button>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    stopFlagRef.current = true;
                  }}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-amber-500 text-slate-950 font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Pause className="w-4 h-4" />
                  <span>Detener ({runProgressPct}%)</span>
                </button>
              )}
            </div>

            {isTrackingRun && (
              <div className="space-y-1">
                <div className="h-2 rounded-full bg-[#0B0F17] overflow-hidden border border-white/10">
                  <div
                    className="h-full bg-[#C83246] transition-all"
                    style={{ width: `${runProgressPct}%` }}
                  />
                </div>
                <p className="text-[11px] font-mono text-slate-300">{runStatusText}</p>
              </div>
            )}
          </div>

          {/* 2. FIELD CALIBRATION */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Ruler className="w-3.5 h-3.5 text-cyan-400" />
                <span>2. Calibración de Campo</span>
              </h3>
              {calibration && (
                <button
                  type="button"
                  onClick={onClearCalibration}
                  className="text-[11px] text-rose-300 hover:underline cursor-pointer"
                >
                  Quitar
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              Traza una línea sobre una medida conocida (ej. radio del círculo central: 9.15 m, ancho del área: 16.5 m) para estimar distancias y velocidad real.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="number"
                step={0.1}
                min={1}
                value={calibration?.knownMeters ?? calMeters}
                onChange={(e) => {
                  const v = Math.max(1, Number(e.target.value));
                  setCalMeters(v);
                  if (calibration) onUpdateCalibration({ knownMeters: v });
                }}
                className="w-20 px-2 py-1.5 rounded-lg bg-[#0B0F17] border border-white/15 font-mono text-white"
              />
              <span className="text-slate-400">m</span>
              <div className="inline-flex rounded-lg border border-white/15 overflow-hidden bg-[#0B0F17]">
                {(['km/h', 'mph'] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => onUpdateCalibration({ speedUnit: unit })}
                    className={`px-2 py-1 text-[11px] cursor-pointer ${
                      (calibration?.speedUnit || 'km/h') === unit
                        ? 'bg-[#3B7DDD] text-white font-semibold'
                        : 'text-slate-400'
                    }`}
                  >
                    {unit}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onSetOverlayMode(overlayMode === 'calibrate' ? 'view' : 'calibrate')}
                className={`ml-auto px-3 py-1.5 rounded-xl border font-semibold cursor-pointer ${
                  overlayMode === 'calibrate'
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                    : 'border-white/15 bg-[#0B0F17] text-slate-200'
                }`}
              >
                {overlayMode === 'calibrate' ? 'Cancelar' : calibration ? 'Recalibrar' : 'Marcar 2 Puntos'}
              </button>
            </div>
          </div>

          {/* 3. TACTICAL DISTANCE LINKS & TRIANGLES */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-2.5 text-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>3. Líneas de Distancia & Triángulos</span>
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {videoTracks.map((t) => {
                const picked = linkSelection.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      setLinkSelection((prev) =>
                        picked ? prev.filter((id) => id !== t.id) : [...prev.slice(-2), t.id]
                      )
                    }
                    className={`px-2 py-1 rounded-lg border text-[11px] cursor-pointer ${
                      picked
                        ? 'border-emerald-400 bg-emerald-500/20 text-white font-semibold'
                        : 'border-white/10 bg-[#0B0F17] text-slate-400'
                    }`}
                  >
                    #{t.jerseyNumber} {t.playerName.split(' ')[0]}
                  </button>
                );
              })}
              {videoTracks.length < 2 && (
                <span className="text-[11px] text-slate-500">Agrega al menos 2 jugadores para conectar.</span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={linkSelection.length !== 2}
                onClick={() => {
                  onAddLink({
                    id: `lnk_${Date.now()}`,
                    videoId: activeVideo.id,
                    kind: 'line',
                    trackIds: [...linkSelection],
                    color: '#111722',
                    showDistance: true,
                    startSec: Math.max(0, currentTimeSec - 1),
                    endSec: Math.min(activeVideo.durationSec || currentTimeSec + 12, currentTimeSec + 12),
                    createdAtISO: new Date().toISOString(),
                  });
                  setLinkSelection([]);
                }}
                className="px-3 py-1.5 rounded-xl border border-white/15 bg-[#0B0F17] disabled:opacity-40 text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <Square className="w-3 h-3" />
                <span>Línea (2 jug.)</span>
              </button>
              <button
                type="button"
                disabled={linkSelection.length !== 3}
                onClick={() => {
                  onAddLink({
                    id: `tri_${Date.now()}`,
                    videoId: activeVideo.id,
                    kind: 'triangle',
                    trackIds: [...linkSelection],
                    color: '#F8FAFC',
                    showDistance: true,
                    startSec: Math.max(0, currentTimeSec - 1),
                    endSec: Math.min(activeVideo.durationSec || currentTimeSec + 12, currentTimeSec + 12),
                    createdAtISO: new Date().toISOString(),
                  });
                  setLinkSelection([]);
                }}
                className="px-3 py-1.5 rounded-xl border border-white/15 bg-[#0B0F17] disabled:opacity-40 text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <Triangle className="w-3 h-3" />
                <span>Triángulo (3 jug.)</span>
              </button>
            </div>
            {videoLinks.length > 0 && (
              <div className="space-y-1 max-h-28 overflow-y-auto pt-1">
                {videoLinks.map((lnk) => (
                  <div
                    key={lnk.id}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0B0F17] border border-white/[0.06] flex items-center justify-between text-[11px]"
                  >
                    <span className="text-slate-300 truncate">
                      {lnk.kind === 'triangle' ? 'Triángulo' : 'Línea'} ·{' '}
                      {lnk.trackIds
                        .map((id) => videoTracks.find((t) => t.id === id)?.jerseyNumber || '?')
                        .map((n) => `#${n}`)
                        .join('–')}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteLink(lnk.id)}
                      className="text-slate-400 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: TRACKED PLAYERS LIST + INDIVIDUAL ANALYTICS */}
        <div className="lg:col-span-7 space-y-4">
          {/* Active Tracked Players */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-2.5 text-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Jugadores en Seguimiento ({videoTracks.length})
            </h3>
            {videoTracks.length === 0 ? (
              <p className="text-slate-400 py-5 text-center">
                Pausa el video, pulsa <strong className="text-white">Seleccionar Jugador</strong> y haz clic o arrastra un rectángulo alrededor de un futbolista.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {videoTracks.map((t) => {
                  const isSel = selectedTrack?.id === t.id;
                  const statusColor =
                    t.status === 'completed'
                      ? 'text-emerald-400'
                      : t.status === 'lost' || t.status === 'failed'
                      ? 'text-amber-400'
                      : t.status === 'tracking'
                      ? 'text-cyan-400'
                      : 'text-slate-400';
                  return (
                    <div
                      key={t.id}
                      onClick={() => onSelectTrackId(t.id)}
                      className={`p-2.5 rounded-xl border cursor-pointer transition-colors ${
                        isSel
                          ? 'border-[#3B7DDD] bg-[#182338]'
                          : 'border-white/[0.08] bg-[#0B0F17] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                            style={{ backgroundColor: t.color }}
                          >
                            {t.jerseyNumber}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-white truncate">{t.playerName}</p>
                            <p className={`text-[10px] font-mono uppercase ${statusColor}`}>
                              {t.status} · {t.keyframes.length} pts
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteTrack(t.id);
                          }}
                          className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {t.lastError && (
                        <p className="mt-1.5 text-[10px] text-amber-300 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          <span>{t.lastError}</span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Selected Player Live Indicator Editor + Individual Analytics */}
          {selectedTrack && selectedMetrics && (
            <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    #{selectedTrack.jerseyNumber} {selectedTrack.playerName}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {selectedTrack.teamSide} · {selectedTrack.roleLabel || 'Sin rol'} · Confianza media:{' '}
                    <span className="font-mono text-slate-200">{Math.round(selectedMetrics.avgConfidence * 100)}%</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportIndividualPDF}
                  className="px-3 py-1.5 rounded-xl bg-[#C83246] hover:bg-[#B22B3D] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Informe PDF Individual</span>
                </button>
              </div>

              {/* Live Indicator Customization */}
              <div className="space-y-1.5">
                <p className="text-[11px] text-slate-400">Indicadores visuales activos en vivo:</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {INDICATOR_OPTIONS.map((opt) => {
                    const active = selectedTrack.indicators.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          const next = active
                            ? selectedTrack.indicators.filter((i) => i !== opt.id)
                            : [...selectedTrack.indicators, opt.id];
                          onUpdateTrack(selectedTrack.id, { indicators: next });
                        }}
                        className={`px-2 py-1 rounded-lg border text-[11px] cursor-pointer ${
                          active
                            ? 'border-[#3B7DDD] bg-[#3B7DDD]/25 text-white font-semibold'
                            : 'border-white/10 bg-[#0B0F17] text-slate-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                  <div className="flex items-center gap-1 ml-2">
                    {TRACK_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => onUpdateTrack(selectedTrack.id, { color: hex })}
                        className={`w-4 h-4 rounded-full border cursor-pointer ${
                          selectedTrack.color === hex ? 'border-white scale-125' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Individual Metrics KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="p-2.5 rounded-xl bg-[#0B0F17] border border-white/[0.06]">
                  <p className="text-[10px] text-slate-400">Distancia</p>
                  <p className="text-sm font-mono font-bold text-white">
                    {selectedMetrics.totalDistMeters !== null
                      ? `${selectedMetrics.totalDistMeters} m`
                      : `${selectedMetrics.totalDistPct}%`}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0B0F17] border border-white/[0.06]">
                  <p className="text-[10px] text-slate-400">Vel. Media</p>
                  <p className="text-sm font-mono font-bold text-white">
                    {selectedMetrics.avgSpeedValue !== null
                      ? `${selectedMetrics.avgSpeedValue} ${selectedMetrics.speedUnit}`
                      : 'Calibrar'}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0B0F17] border border-white/[0.06]">
                  <p className="text-[10px] text-slate-400">Vel. Máxima</p>
                  <p className="text-sm font-mono font-bold text-emerald-400">
                    {selectedMetrics.maxSpeedValue !== null
                      ? `${selectedMetrics.maxSpeedValue} ${selectedMetrics.speedUnit}`
                      : 'Calibrar'}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0B0F17] border border-white/[0.06]">
                  <p className="text-[10px] text-slate-400">Participación</p>
                  <p className="text-sm font-mono font-bold text-[#3B7DDD]">
                    {playerClips.current.length} clips
                  </p>
                </div>
              </div>

              {/* Real Heatmap & Trajectory SVG */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-slate-300">Mapa de Calor & Trayectoria Real</p>
                  <svg viewBox="0 0 100 62" className="w-full rounded-xl bg-[#0E2417] border border-white/10">
                    <rect x="2" y="2" width="96" height="58" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.5" />
                    <line x1="50" y1="2" x2="50" y2="60" stroke="rgba(255,255,255,0.22)" strokeWidth="0.5" />
                    <circle cx="50" cy="31" r="8" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="0.45" />
                    {selectedMetrics.heatmap.map((row, r) =>
                      row.map((val, c) =>
                        val > 0 ? (
                          <rect
                            key={`${r}_${c}`}
                            x={2 + c * 12}
                            y={2 + r * 11.6}
                            width="12"
                            height="11.6"
                            fill={`rgba(200, 50, 70, ${Math.min(0.82, val * 0.78)})`}
                          />
                        ) : null
                      )
                    )}
                    {selectedTrack.keyframes.length > 1 && (
                      <polyline
                        points={selectedTrack.keyframes.map((k) => `${2 + k.x * 0.96},${2 + k.y * 0.58}`).join(' ')}
                        fill="none"
                        stroke="#F8FAFC"
                        strokeWidth="0.7"
                        strokeOpacity="0.9"
                      />
                    )}
                  </svg>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-slate-300">Ocupación de Zonas</p>
                  {[
                    { label: 'Defensiva', pct: selectedMetrics.zoneShares.defensiva, color: 'bg-[#3B7DDD]' },
                    { label: 'Media', pct: selectedMetrics.zoneShares.media, color: 'bg-emerald-500' },
                    { label: 'Ofensiva', pct: selectedMetrics.zoneShares.ofensiva, color: 'bg-[#C83246]' },
                  ].map((z) => (
                    <div key={z.label} className="space-y-0.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-400">{z.label}</span>
                        <span className="font-mono text-white">{z.pct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-[#0B0F17] overflow-hidden">
                        <div className={`h-full ${z.color}`} style={{ width: `${z.pct}%` }} />
                      </div>
                    </div>
                  ))}
                  {athleteHistoryTracks.length > 0 && (
                    <p className="text-[10px] text-cyan-300 pt-1">
                      Historial vinculado: {athleteHistoryTracks.length} seguimiento(s) en otros partidos.
                    </p>
                  )}
                  {playerClips.otherMatches.length > 0 && (
                    <p className="text-[10px] text-slate-400">
                      Comparativa: +{playerClips.otherMatches.length} clip(s) en otros videos.
                    </p>
                  )}
                </div>
              </div>

              {/* Coach Notes */}
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400 block">Observaciones del entrenador:</label>
                <textarea
                  rows={2}
                  value={selectedTrack.coachNotes || ''}
                  onChange={(e) => onUpdateTrack(selectedTrack.id, { coachNotes: e.target.value })}
                  placeholder="Anotaciones tácticas, perfilamiento, coberturas y seguimiento individual..."
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white resize-none"
                />
              </div>

              <button
                type="button"
                disabled={isExportingVideo || isYoutube}
                onClick={() => void handleExportWebM()}
                className="w-full py-2 rounded-xl border border-[#3B7DDD]/50 bg-[#182338] text-white font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar Clip Anotado (WebM)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
