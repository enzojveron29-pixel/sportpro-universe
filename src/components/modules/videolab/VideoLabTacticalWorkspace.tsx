import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  Compass,
  FileText,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shield,
  Target,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  SetPieceArrow,
  SetPieceCategory,
  SetPiecePhase,
  VideoLabEventClip,
  VideoLabPlayerDossier,
  VideoLabRivalDossier,
  VideoLabSetPieceRoutine,
  VideoLabTacticalAnalysis,
  VideoLabVideoAsset,
} from '../../../types/videolab';
import { formatTimecode } from '../../../lib/videoLabUtils';

interface VideoLabTacticalWorkspaceProps {
  mode: 'tactica' | 'jugador' | 'rival' | 'pelota_parada';
  activeVideo: VideoLabVideoAsset;
  videos: VideoLabVideoAsset[];
  clips: VideoLabEventClip[];
  athletes: Array<{
    id: string;
    fullName: string;
    categoryName: string;
    jerseyNumber?: string;
    positionOrSpecialty?: string;
  }>;
  initialAthleteId?: string;
  initialRivalName?: string;
  tacticalAnalyses: VideoLabTacticalAnalysis[];
  playerDossiers: VideoLabPlayerDossier[];
  rivalDossiers: VideoLabRivalDossier[];
  setPieces: VideoLabSetPieceRoutine[];
  canManage: boolean;
  onSaveTacticalAnalysis: (item: VideoLabTacticalAnalysis) => void;
  onSavePlayerDossier: (item: VideoLabPlayerDossier) => void;
  onSaveRivalDossier: (item: VideoLabRivalDossier) => void;
  onDeleteRivalDossier: (id: string) => void;
  onSaveSetPiece: (item: VideoLabSetPieceRoutine) => void;
  onDeleteSetPiece: (id: string) => void;
  onJumpToClip: (clip: VideoLabEventClip) => void;
  onGenerateReport: (payload: {
    kind: 'equipo' | 'jugador' | 'rival' | 'pelota_parada';
    title: string;
    summary: string;
    conclusions: string;
    clipIds: string[];
    athleteId?: string;
    rivalId?: string;
  }) => void;
  onNotify: (msg: string) => void;
}

const SET_PIECE_CATEGORIES: SetPieceCategory[] = [
  'Córner Ofensivo',
  'Córner Defensivo',
  'Tiro Libre Directo',
  'Tiro Libre Indirecto',
  'Lateral Largo',
  'Penal',
];

export const VideoLabTacticalWorkspace: React.FC<VideoLabTacticalWorkspaceProps> = ({
  mode,
  activeVideo,
  videos,
  clips,
  athletes,
  initialAthleteId,
  initialRivalName,
  tacticalAnalyses,
  playerDossiers,
  rivalDossiers,
  setPieces,
  canManage,
  onSaveTacticalAnalysis,
  onSavePlayerDossier,
  onSaveRivalDossier,
  onDeleteRivalDossier,
  onSaveSetPiece,
  onDeleteSetPiece,
  onJumpToClip,
  onGenerateReport,
  onNotify,
}) => {
  const videoClips = useMemo(
    () => clips.filter((c) => c.videoId === activeVideo.id),
    [clips, activeVideo.id]
  );

  // =========================================================================
  // 1. TACTICAL ANALYSIS STATE
  // =========================================================================
  const existingTactical = useMemo(
    () => tacticalAnalyses.find((t) => t.videoId === activeVideo.id),
    [tacticalAnalyses, activeVideo.id]
  );

  const [tacticalForm, setTacticalForm] = useState<VideoLabTacticalAnalysis>(() =>
    existingTactical || {
      id: `tac_${activeVideo.id}`,
      videoId: activeVideo.id,
      title: `Análisis Táctico · ${activeVideo.title}`,
      systemOfPlay: '1-4-3-3',
      defensiveBlockHeight: 'Medio',
      pressingModel: '',
      defensiveOrganization: '',
      buildupPattern: '',
      widthAndDepth: '',
      numericalSuperiorities: '',
      runsAndMovements: '',
      offensiveTransition: '',
      defensiveTransition: '',
      linesBehavior: { defensa: '', laterales: '', centrales: '', mediocampo: '', delanteros: '' },
      wingVsCentralPlay: '',
      setPiecesNotes: '',
      linkedClipIds: [],
      collectiveSummary: '',
      updatedAtISO: new Date().toISOString(),
    }
  );

  useEffect(() => {
    const found = tacticalAnalyses.find((t) => t.videoId === activeVideo.id);
    if (found) {
      setTacticalForm(found);
    } else {
      setTacticalForm({
        id: `tac_${activeVideo.id}`,
        videoId: activeVideo.id,
        title: `Análisis Táctico · ${activeVideo.title}`,
        systemOfPlay: '1-4-3-3',
        defensiveBlockHeight: 'Medio',
        pressingModel: '',
        defensiveOrganization: '',
        buildupPattern: '',
        widthAndDepth: '',
        numericalSuperiorities: '',
        runsAndMovements: '',
        offensiveTransition: '',
        defensiveTransition: '',
        linesBehavior: { defensa: '', laterales: '', centrales: '', mediocampo: '', delanteros: '' },
        wingVsCentralPlay: '',
        setPiecesNotes: '',
        linkedClipIds: [],
        collectiveSummary: '',
        updatedAtISO: new Date().toISOString(),
      });
    }
  }, [activeVideo.id, activeVideo.title, tacticalAnalyses]);

  // =========================================================================
  // 2. INDIVIDUAL PLAYER ANALYSIS STATE
  // =========================================================================
  const [selectedAthleteId, setSelectedAthleteId] = useState<string>(
    initialAthleteId || athletes[0]?.id || ''
  );

  useEffect(() => {
    if (initialAthleteId) setSelectedAthleteId(initialAthleteId);
    else if (!selectedAthleteId && athletes[0]?.id) setSelectedAthleteId(athletes[0].id);
  }, [initialAthleteId, athletes, selectedAthleteId]);

  const selectedAthlete = useMemo(
    () => athletes.find((a) => a.id === selectedAthleteId) || null,
    [athletes, selectedAthleteId]
  );

  const athleteClips = useMemo(() => {
    if (!selectedAthlete) return [];
    const nameLower = selectedAthlete.fullName.toLowerCase();
    const numToken = selectedAthlete.jerseyNumber ? `#${selectedAthlete.jerseyNumber}` : '';
    return clips.filter(
      (c) =>
        c.playerIds.includes(selectedAthlete.id) ||
        c.players.some(
          (p) =>
            p.toLowerCase().includes(nameLower) ||
            (numToken && p.includes(numToken))
        )
    );
  }, [clips, selectedAthlete]);

  const [playerForm, setPlayerForm] = useState<VideoLabPlayerDossier | null>(null);

  useEffect(() => {
    if (!selectedAthlete) {
      setPlayerForm(null);
      return;
    }
    const existing = playerDossiers.find((d) => d.athleteId === selectedAthlete.id);
    setPlayerForm(
      existing || {
        id: `pd_${selectedAthlete.id}`,
        athleteId: selectedAthlete.id,
        athleteName: selectedAthlete.fullName,
        position: selectedAthlete.positionOrSpecialty || 'Jugador de Campo',
        categoryName: selectedAthlete.categoryName,
        strengths: '',
        areasToImprove: '',
        coachNotes: '',
        decisionMakingSummary: '',
        offBallMovementsNotes: '',
        updatedAtISO: new Date().toISOString(),
      }
    );
  }, [selectedAthlete, playerDossiers]);

  // =========================================================================
  // 3. RIVAL SCOUTING STATE
  // =========================================================================
  const [selectedRivalId, setSelectedRivalId] = useState<string>(rivalDossiers[0]?.id || '');
  const [rivalForm, setRivalForm] = useState<VideoLabRivalDossier | null>(null);
  const [newCompMatchLabel, setNewCompMatchLabel] = useState('');
  const [newCompFormation, setNewCompFormation] = useState('');
  const [newCompFinding, setNewCompFinding] = useState('');

  useEffect(() => {
    if (initialRivalName) {
      const match = rivalDossiers.find((r) =>
        r.rivalName.toLowerCase().includes(initialRivalName.toLowerCase())
      );
      if (match) setSelectedRivalId(match.id);
    }
  }, [initialRivalName, rivalDossiers]);

  useEffect(() => {
    const found = rivalDossiers.find((r) => r.id === selectedRivalId) || rivalDossiers[0] || null;
    setRivalForm(found ? { ...found } : null);
  }, [selectedRivalId, rivalDossiers]);

  // =========================================================================
  // 4. SET PIECES (PELOTA PARADA) INTERACTIVE ANIMATED BOARD
  // =========================================================================
  const [selectedAbpId, setSelectedAbpId] = useState<string>(setPieces[0]?.id || '');
  const [abpForm, setAbpForm] = useState<VideoLabSetPieceRoutine | null>(setPieces[0] || null);
  const [activePhaseIdx, setActivePhaseIdx] = useState(0);
  const [abpPlaying, setAbpPlaying] = useState(false);
  const [abpInterpT, setAbpInterpT] = useState(0); // 0..1 between phaseIdx and next
  const [abpDrawKind, setAbpDrawKind] = useState<'move' | SetPieceArrow['kind']>('move');
  const [draggingTokenId, setDraggingTokenId] = useState<string | null>(null);
  const [draftArrowStart, setDraftArrowStart] = useState<{ x: number; y: number } | null>(null);
  const svgBoardRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const found = setPieces.find((s) => s.id === selectedAbpId) || setPieces[0] || null;
    setAbpForm(found ? JSON.parse(JSON.stringify(found)) : null);
    setActivePhaseIdx(0);
    setAbpInterpT(0);
    setAbpPlaying(false);
  }, [selectedAbpId, setPieces]);

  useEffect(() => {
    if (!abpPlaying || !abpForm || abpForm.phases.length < 2) return;
    const id = window.setInterval(() => {
      setAbpInterpT((prev) => {
        const next = prev + 0.04;
        if (next >= 1) {
          setActivePhaseIdx((idx) => (idx + 1 >= abpForm.phases.length - 1 ? 0 : idx + 1));
          return 0;
        }
        return next;
      });
    }, 50);
    return () => window.clearInterval(id);
  }, [abpPlaying, abpForm]);

  const activeAbpPhase: SetPiecePhase | null = abpForm?.phases[activePhaseIdx] || null;

  const renderedAbpTokens = useMemo(() => {
    if (!abpForm || !activeAbpPhase) return [];
    if (!abpPlaying || activePhaseIdx >= abpForm.phases.length - 1) {
      return activeAbpPhase.tokens;
    }
    const nextPhase = abpForm.phases[activePhaseIdx + 1];
    return activeAbpPhase.tokens.map((tok) => {
      const target = nextPhase.tokens.find((nt) => nt.id === tok.id);
      if (!target) return tok;
      return {
        ...tok,
        x: tok.x + (target.x - tok.x) * abpInterpT,
        y: tok.y + (target.y - tok.y) * abpInterpT,
      };
    });
  }, [abpForm, activeAbpPhase, abpPlaying, activePhaseIdx, abpInterpT]);

  const toBoardPercent = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(2, Math.min(98, Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(1)))),
      y: Math.max(4, Math.min(96, Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(1)))),
    };
  };

  // =========================================================================
  // RENDER BY MODE
  // =========================================================================
  if (mode === 'tactica') {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#C83246]" />
              <span>Análisis Táctico Colectivo · {activeVideo.title}</span>
            </h2>
            <p className="text-xs text-slate-400">
              Sistemas, alturas de bloque, presiones, salidas, comportamientos por línea y vinculación de clips.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onGenerateReport({
                  kind: 'equipo',
                  title: `Informe Táctico Colectivo · ${activeVideo.title}`,
                  summary: `${tacticalForm.systemOfPlay} · Bloque ${tacticalForm.defensiveBlockHeight}. ${tacticalForm.collectiveSummary}`,
                  conclusions: `Presión: ${tacticalForm.pressingModel}. Salida: ${tacticalForm.buildupPattern}.`,
                  clipIds: tacticalForm.linkedClipIds.length > 0 ? tacticalForm.linkedClipIds : videoClips.map((c) => c.id),
                });
              }}
              className="px-3 py-2 rounded-xl border border-white/15 bg-[#161E2E] text-xs text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[#3B7DDD]" />
              <span>Generar Informe Colectivo</span>
            </button>
            {canManage && (
              <button
                type="button"
                onClick={() => {
                  onSaveTacticalAnalysis({ ...tacticalForm, updatedAtISO: new Date().toISOString() });
                  onNotify('Análisis táctico guardado.');
                }}
                className="px-4 py-2 rounded-xl bg-[#C83246] hover:bg-[#B22B3D] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Guardar Análisis</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Sistema de Juego</label>
                <input
                  type="text"
                  disabled={!canManage}
                  value={tacticalForm.systemOfPlay}
                  onChange={(e) => setTacticalForm({ ...tacticalForm, systemOfPlay: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Altura de Bloque</label>
                <select
                  disabled={!canManage}
                  value={tacticalForm.defensiveBlockHeight}
                  onChange={(e) =>
                    setTacticalForm({
                      ...tacticalForm,
                      defensiveBlockHeight: e.target.value as VideoLabTacticalAnalysis['defensiveBlockHeight'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white"
                >
                  <option value="Alto">Bloque Alto</option>
                  <option value="Medio">Bloque Medio</option>
                  <option value="Bajo">Bloque Bajo</option>
                  <option value="Mixto">Mixto / Variable</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                ['pressingModel', 'Presión Alta / Media / Baja'],
                ['defensiveOrganization', 'Organización Defensiva'],
                ['buildupPattern', 'Salidas desde el Fondo & Construcción'],
                ['widthAndDepth', 'Amplitud y Profundidad'],
                ['numericalSuperiorities', 'Superioridades Numéricas / Posicionales'],
                ['runsAndMovements', 'Desmarques y Rupturas'],
                ['offensiveTransition', 'Transiciones Ofensivas'],
                ['defensiveTransition', 'Transiciones Defensivas'],
                ['wingVsCentralPlay', 'Ataques por Banda vs Centrales'],
                ['setPiecesNotes', 'Notas de Pelota Parada'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="block text-[11px] text-slate-400 mb-1">{label}</label>
                  <textarea
                    rows={2}
                    disabled={!canManage}
                    value={tacticalForm[key as keyof VideoLabTacticalAnalysis] as string}
                    onChange={(e) => setTacticalForm({ ...tacticalForm, [key]: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white resize-none"
                  />
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-white/[0.08] space-y-2">
              <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                Comportamiento por Líneas y Puestos
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {(
                  [
                    ['defensa', 'Línea Defensiva'],
                    ['laterales', 'Laterales'],
                    ['centrales', 'Centrales'],
                    ['mediocampo', 'Mediocampistas'],
                    ['delanteros', 'Delanteros'],
                  ] as const
                ).map(([lineKey, lineLabel]) => (
                  <div key={lineKey}>
                    <label className="block text-[10px] text-slate-400 mb-1">{lineLabel}</label>
                    <input
                      type="text"
                      disabled={!canManage}
                      value={tacticalForm.linesBehavior[lineKey]}
                      onChange={(e) =>
                        setTacticalForm({
                          ...tacticalForm,
                          linesBehavior: { ...tacticalForm.linesBehavior, [lineKey]: e.target.value },
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B0F17] border border-white/10 text-white"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Conclusión Táctica Colectiva</label>
              <textarea
                rows={2}
                disabled={!canManage}
                value={tacticalForm.collectiveSummary}
                onChange={(e) => setTacticalForm({ ...tacticalForm, collectiveSummary: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white resize-none"
              />
            </div>
          </div>

          {/* Linked Video Clips Column */}
          <div className="lg:col-span-4 rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-3 h-fit">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Clips Vinculados al Plan Táctico ({tacticalForm.linkedClipIds.length})
            </h3>
            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {videoClips.map((c) => {
                const linked = tacticalForm.linkedClipIds.includes(c.id);
                return (
                  <div
                    key={c.id}
                    className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                      linked ? 'border-[#3B7DDD] bg-[#182338]' : 'border-white/[0.08] bg-[#0B0F17]'
                    }`}
                  >
                    <label className="flex items-start gap-2 min-w-0 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        disabled={!canManage}
                        checked={linked}
                        onChange={() =>
                          setTacticalForm({
                            ...tacticalForm,
                            linkedClipIds: linked
                              ? tacticalForm.linkedClipIds.filter((id) => id !== c.id)
                              : [...tacticalForm.linkedClipIds, c.id],
                          })
                        }
                        className="mt-0.5 accent-[#3B7DDD]"
                      />
                      <span className="min-w-0">
                        <span className="block font-semibold text-white truncate">{c.title || c.tag}</span>
                        <span className="block text-[10px] font-mono text-slate-400">
                          {formatTimecode(c.startSec)} – {formatTimecode(c.endSec)} · {c.phase}
                        </span>
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => onJumpToClip(c)}
                      className="p-1.5 rounded-lg bg-[#C83246] text-white cursor-pointer shrink-0"
                    >
                      <Play className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'jugador') {
    const countsByOutcome = {
      Positivo: athleteClips.filter((c) => c.outcome === 'Positivo').length,
      AMejorar: athleteClips.filter((c) => c.outcome === 'A Mejorar' || c.outcome === 'Crítico').length,
      Recuperaciones: athleteClips.filter((c) => c.tag.toLowerCase().includes('recuper')).length,
      Perdidas: athleteClips.filter((c) => c.tag.toLowerCase().includes('pérdid')).length,
    };

    const crossMatchBreakdown = videos
      .map((v) => ({
        video: v,
        count: athleteClips.filter((c) => c.videoId === v.id).length,
      }))
      .filter((row) => row.count > 0);

    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <UserCheck className="w-5 h-5 text-[#3B7DDD]" />
            <div>
              <h2 className="text-base font-bold text-white">Análisis Individual de Jugadores</h2>
              <p className="text-xs text-slate-400">
                Integrado con el padrón de deportistas: participaciones, clips exactos y evolución entre partidos.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedAthleteId}
              onChange={(e) => setSelectedAthleteId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/15 text-xs text-white"
            >
              {athletes.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.jerseyNumber ? `#${a.jerseyNumber} ` : ''}
                  {a.fullName} ({a.categoryName})
                </option>
              ))}
            </select>

            {playerForm && (
              <button
                type="button"
                onClick={() =>
                  onGenerateReport({
                    kind: 'jugador',
                    title: `Informe Individual · ${playerForm.athleteName}`,
                    summary: `Fortalezas: ${playerForm.strengths || 'En evaluación'}. Toma de decisiones: ${playerForm.decisionMakingSummary || '—'}`,
                    conclusions: `Aspectos a mejorar: ${playerForm.areasToImprove || '—'}. Notas DT: ${playerForm.coachNotes || '—'}`,
                    clipIds: athleteClips.map((c) => c.id),
                    athleteId: playerForm.athleteId,
                  })
                }
                className="px-3 py-2 rounded-xl border border-white/15 bg-[#161E2E] text-xs text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-[#3B7DDD]" />
                <span>Generar Informe Jugador</span>
              </button>
            )}
          </div>
        </div>

        {!selectedAthlete || !playerForm ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-8 text-center text-xs text-slate-400">
            No hay deportistas registrados en esta institución todavía.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 space-y-4">
              {/* Real tagged metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { label: 'Clips Vinculados', val: athleteClips.length },
                  { label: 'Acciones Positivas', val: countsByOutcome.Positivo },
                  { label: 'A Mejorar / Críticas', val: countsByOutcome.AMejorar },
                  { label: 'Recup. / Pérdidas', val: `${countsByOutcome.Recuperaciones} / ${countsByOutcome.Perdidas}` },
                ].map((kpi) => (
                  <div key={kpi.label} className="rounded-xl border border-white/[0.08] bg-[#111722] p-3">
                    <p className="text-[10px] font-mono uppercase text-slate-400">{kpi.label}</p>
                    <p className="text-lg font-bold font-mono tabular-nums text-white mt-0.5">{kpi.val}</p>
                  </div>
                ))}
              </div>

              {/* Dossier Form */}
              <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-white flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-[#C83246]" />
                    Ficha Cualitativa · {selectedAthlete.fullName}
                  </h3>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => {
                        onSavePlayerDossier({ ...playerForm, updatedAtISO: new Date().toISOString() });
                        onNotify(`Ficha individual de ${playerForm.athleteName} guardada.`);
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-[#C83246] text-white font-semibold cursor-pointer"
                    >
                      Guardar Ficha
                    </button>
                  )}
                </div>

                {[
                  ['decisionMakingSummary', 'Participaciones y Toma de Decisiones'],
                  ['offBallMovementsNotes', 'Movimientos sin Balón y Perfilamiento'],
                  ['strengths', 'Fortalezas Destacadas'],
                  ['areasToImprove', 'Aspectos a Mejorar / Correcciones'],
                  ['coachNotes', 'Notas Confidenciales del Cuerpo Técnico'],
                ].map(([field, label]) => (
                  <div key={field}>
                    <label className="block text-[11px] text-slate-400 mb-1">{label}</label>
                    <textarea
                      rows={2}
                      disabled={!canManage}
                      value={playerForm[field as keyof VideoLabPlayerDossier] as string}
                      onChange={(e) => setPlayerForm({ ...playerForm, [field]: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white resize-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Cross-Match Evolution + Exact Linked Clips */}
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Evolución por Partido / Sesión
                </h4>
                {crossMatchBreakdown.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Etiqueta jugadas asociando a este jugador para registrar su evolución entre partidos.
                  </p>
                ) : (
                  <div className="space-y-1.5 text-xs">
                    {crossMatchBreakdown.map(({ video, count }) => (
                      <div
                        key={video.id}
                        className="px-3 py-2 rounded-xl border border-white/[0.08] bg-[#0B0F17] flex items-center justify-between"
                      >
                        <span className="text-slate-200 truncate">{video.title}</span>
                        <span className="font-mono text-[#3B7DDD] shrink-0">{count} acciones</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Clips Exactos del Jugador ({athleteClips.length})
                </h4>
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {athleteClips.map((c) => (
                    <div
                      key={c.id}
                      className="p-2.5 rounded-xl border border-white/[0.08] bg-[#0B0F17] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-white truncate">{c.title || c.tag}</p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {formatTimecode(c.startSec)} – {formatTimecode(c.endSec)} · {c.outcome}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onJumpToClip(c)}
                        className="p-1.5 rounded-lg bg-[#C83246] text-white cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (mode === 'rival') {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#C68A32]" />
              <span>Análisis de Rivales & Informes Pre-Partido</span>
            </h2>
            <p className="text-xs text-slate-400">
              Formaciones, variantes, salida, presión, vigilancia, fortalezas/debilidades y comparación entre partidos.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={rivalForm?.id || ''}
              onChange={(e) => setSelectedRivalId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/15 text-xs text-white"
            >
              {rivalDossiers.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.rivalName} ({r.baseFormation})
                </option>
              ))}
            </select>
            {canManage && (
              <button
                type="button"
                onClick={() => {
                  const created: VideoLabRivalDossier = {
                    id: `riv_${Date.now()}`,
                    rivalName: initialRivalName || `Nuevo Rival ${rivalDossiers.length + 1}`,
                    competition: activeVideo.competition || 'Torneo Oficial',
                    baseFormation: '1-4-4-2',
                    tacticalVariants: '',
                    buildup: '',
                    pressing: '',
                    restDefense: '',
                    attackingPatterns: '',
                    transitions: '',
                    setPieces: '',
                    strengths: '',
                    weaknesses: '',
                    keyPlayers: [],
                    gamePatterns: [],
                    referenceClipIds: [],
                    matchComparisonNotes: [],
                    preMatchDossier: '',
                    updatedAtISO: new Date().toISOString(),
                  };
                  onSaveRivalDossier(created);
                  setSelectedRivalId(created.id);
                }}
                className="px-3 py-2 rounded-xl border border-white/15 bg-[#161E2E] text-xs text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nuevo Rival</span>
              </button>
            )}
            {rivalForm && (
              <button
                type="button"
                onClick={() =>
                  onGenerateReport({
                    kind: 'rival',
                    title: `Dossier Pre-Partido · vs ${rivalForm.rivalName}`,
                    summary: `Formación ${rivalForm.baseFormation}. Variantes: ${rivalForm.tacticalVariants}. Fortalezas: ${rivalForm.strengths}.`,
                    conclusions: `Debilidades a explotar: ${rivalForm.weaknesses}. Plan: ${rivalForm.preMatchDossier}`,
                    clipIds: rivalForm.referenceClipIds,
                    rivalId: rivalForm.id,
                  })
                }
                className="px-3 py-2 rounded-xl bg-[#3B7DDD] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Dossier Pre-Partido PDF</span>
              </button>
            )}
          </div>
        </div>

        {rivalForm && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-8 rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  disabled={!canManage}
                  value={rivalForm.rivalName}
                  onChange={(e) => setRivalForm({ ...rivalForm, rivalName: e.target.value })}
                  placeholder="Nombre del Rival"
                  className="px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white font-semibold"
                />
                <input
                  type="text"
                  disabled={!canManage}
                  value={rivalForm.baseFormation}
                  onChange={(e) => setRivalForm({ ...rivalForm, baseFormation: e.target.value })}
                  placeholder="Formación base (1-4-4-2)"
                  className="px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white"
                />
                <input
                  type="text"
                  disabled={!canManage}
                  value={rivalForm.competition}
                  onChange={(e) => setRivalForm({ ...rivalForm, competition: e.target.value })}
                  placeholder="Competición"
                  className="px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  ['tacticalVariants', 'Variantes Tácticas'],
                  ['buildup', 'Salida desde el Fondo'],
                  ['pressing', 'Modelo de Presión'],
                  ['restDefense', 'Vigilancias / Rest Defense'],
                  ['attackingPatterns', 'Patrones de Ataque'],
                  ['transitions', 'Transiciones Ofensivas / Defensivas'],
                  ['setPieces', 'Pelota Parada Rival'],
                  ['strengths', 'Fortalezas'],
                  ['weaknesses', 'Debilidades Explotables'],
                  ['preMatchDossier', 'Plan de Partido Sugerido'],
                ].map(([field, label]) => (
                  <div key={field}>
                    <label className="block text-[11px] text-slate-400 mb-1">{label}</label>
                    <textarea
                      rows={2}
                      disabled={!canManage}
                      value={rivalForm[field as keyof VideoLabRivalDossier] as string}
                      onChange={(e) => setRivalForm({ ...rivalForm, [field]: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white resize-none"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Jugadores Clave (coma)</label>
                  <input
                    type="text"
                    disabled={!canManage}
                    value={rivalForm.keyPlayers.join(', ')}
                    onChange={(e) =>
                      setRivalForm({
                        ...rivalForm,
                        keyPlayers: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Patrones de Juego (coma)</label>
                  <input
                    type="text"
                    disabled={!canManage}
                    value={rivalForm.gamePatterns.join(', ')}
                    onChange={(e) =>
                      setRivalForm({
                        ...rivalForm,
                        gamePatterns: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white"
                  />
                </div>
              </div>

              {canManage && (
                <div className="flex justify-between pt-2 border-t border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => onDeleteRivalDossier(rivalForm.id)}
                    className="px-3 py-1.5 rounded-xl border border-rose-500/30 text-rose-300 text-xs cursor-pointer"
                  >
                    Eliminar Rival
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSaveRivalDossier({ ...rivalForm, updatedAtISO: new Date().toISOString() });
                      onNotify(`Ficha de rival "${rivalForm.rivalName}" guardada.`);
                    }}
                    className="px-4 py-1.5 rounded-xl bg-[#C83246] text-white font-semibold cursor-pointer"
                  >
                    Guardar Rival
                  </button>
                </div>
              )}
            </div>

            {/* Right: Multi-match comparison + Reference Clips */}
            <div className="lg:col-span-4 space-y-4 text-xs">
              <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-2.5">
                <h4 className="font-bold uppercase tracking-wider text-slate-300">
                  Comparación Entre Partidos ({rivalForm.matchComparisonNotes.length})
                </h4>
                {rivalForm.matchComparisonNotes.map((mc) => (
                  <div key={mc.id} className="p-2.5 rounded-xl border border-white/[0.08] bg-[#0B0F17]">
                    <p className="font-semibold text-white">
                      {mc.matchLabel} · {mc.formation}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{mc.keyFinding}</p>
                  </div>
                ))}
                {canManage && (
                  <div className="space-y-1.5 pt-1">
                    <input
                      type="text"
                      value={newCompMatchLabel}
                      onChange={(e) => setNewCompMatchLabel(e.target.value)}
                      placeholder="Partido observado (ej. Fecha 12)"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B0F17] border border-white/10 text-white"
                    />
                    <input
                      type="text"
                      value={newCompFormation}
                      onChange={(e) => setNewCompFormation(e.target.value)}
                      placeholder="Sistema usado"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B0F17] border border-white/10 text-white"
                    />
                    <input
                      type="text"
                      value={newCompFinding}
                      onChange={(e) => setNewCompFinding(e.target.value)}
                      placeholder="Hallazgo táctico"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B0F17] border border-white/10 text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newCompMatchLabel.trim() || !newCompFinding.trim()) return;
                        const updated: VideoLabRivalDossier = {
                          ...rivalForm,
                          matchComparisonNotes: [
                            ...rivalForm.matchComparisonNotes,
                            {
                              id: `mc_${Date.now()}`,
                              matchLabel: newCompMatchLabel.trim(),
                              dateISO: new Date().toISOString().slice(0, 10),
                              formation: newCompFormation.trim() || rivalForm.baseFormation,
                              keyFinding: newCompFinding.trim(),
                            },
                          ],
                        };
                        setRivalForm(updated);
                        onSaveRivalDossier(updated);
                        setNewCompMatchLabel('');
                        setNewCompFormation('');
                        setNewCompFinding('');
                      }}
                      className="w-full py-1.5 rounded-lg bg-[#3B7DDD] text-white font-semibold cursor-pointer"
                    >
                      Agregar Registro Comparativo
                    </button>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-2">
                <h4 className="font-bold uppercase tracking-wider text-slate-300">Clips de Referencia</h4>
                <div className="space-y-1.5 max-h-60 overflow-y-auto">
                  {videoClips.map((c) => {
                    const checked = rivalForm.referenceClipIds.includes(c.id);
                    return (
                      <div key={c.id} className="p-2 rounded-xl border border-white/[0.08] bg-[#0B0F17] flex items-center justify-between gap-2">
                        <label className="flex items-center gap-2 min-w-0 cursor-pointer">
                          <input
                            type="checkbox"
                            disabled={!canManage}
                            checked={checked}
                            onChange={() =>
                              setRivalForm({
                                ...rivalForm,
                                referenceClipIds: checked
                                  ? rivalForm.referenceClipIds.filter((id) => id !== c.id)
                                  : [...rivalForm.referenceClipIds, c.id],
                              })
                            }
                            className="accent-[#3B7DDD]"
                          />
                          <span className="truncate text-white">{c.title || c.tag}</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => onJumpToClip(c)}
                          className="p-1 rounded bg-[#C83246] text-white cursor-pointer"
                        >
                          <Play className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 4. PELOTA PARADA (SET PIECES) ANIMATED BOARD
  // =========================================================================
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Target className="w-4 h-4 text-[#735EC2]" />
            <span>Pelota Parada (ABP) · Pizarra Animable & Videos</span>
          </h2>
          <p className="text-xs text-slate-400">
            Córners, tiros libres, laterales y penales: diseña bloqueos, desmarques, despejes y segundas jugadas con animación.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={abpForm?.id || ''}
            onChange={(e) => setSelectedAbpId(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/15 text-xs text-white"
          >
            {setPieces.map((s) => (
              <option key={s.id} value={s.id}>
                {s.category} · {s.title}
              </option>
            ))}
          </select>

          {canManage && (
            <button
              type="button"
              onClick={() => {
                const baseTokens = setPieces[0]?.phases[0]?.tokens || [
                  { id: 't_b', label: 'B', team: 'ball' as const, x: 95, y: 10 },
                  { id: 't_9', label: '9', team: 'home' as const, x: 86, y: 48 },
                  { id: 't_6', label: '6', team: 'home' as const, x: 87, y: 55 },
                  { id: 't_a1', label: 'GK', team: 'away' as const, x: 96, y: 50 },
                ];
                const created: VideoLabSetPieceRoutine = {
                  id: `abp_${Date.now()}`,
                  title: `Nueva Rutina ABP #${setPieces.length + 1}`,
                  category: 'Córner Ofensivo',
                  side: 'Propio',
                  blocksDetail: '',
                  runsDetail: '',
                  clearancesDetail: '',
                  secondBallsDetail: '',
                  linkedClipIds: [],
                  updatedAtISO: new Date().toISOString(),
                  phases: [
                    {
                      id: `ph_${Date.now()}_1`,
                      name: '1. Posición Inicial',
                      durationSec: 2,
                      tokens: JSON.parse(JSON.stringify(baseTokens)),
                      arrows: [],
                      note: 'Posición de partida',
                    },
                    {
                      id: `ph_${Date.now()}_2`,
                      name: '2. Ejecución',
                      durationSec: 2,
                      tokens: JSON.parse(JSON.stringify(baseTokens)),
                      arrows: [],
                      note: 'Movimientos sincronizados',
                    },
                  ],
                };
                onSaveSetPiece(created);
                setSelectedAbpId(created.id);
              }}
              className="px-3 py-2 rounded-xl border border-white/15 bg-[#161E2E] text-xs text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nueva Rutina ABP</span>
            </button>
          )}
        </div>
      </div>

      {abpForm && activeAbpPhase && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Interactive SVG Pitch Board */}
          <div className="lg:col-span-7 rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                {abpForm.phases.map((ph, idx) => (
                  <button
                    key={ph.id}
                    type="button"
                    onClick={() => {
                      setAbpPlaying(false);
                      setAbpInterpT(0);
                      setActivePhaseIdx(idx);
                    }}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer ${
                      activePhaseIdx === idx
                        ? 'border-[#735EC2] bg-[#735EC2]/25 text-white font-semibold'
                        : 'border-white/10 bg-[#0B0F17] text-slate-400'
                    }`}
                  >
                    {ph.name}
                  </button>
                ))}
                {canManage && (
                  <button
                    type="button"
                    onClick={() => {
                      const cloned: SetPiecePhase = {
                        ...JSON.parse(JSON.stringify(activeAbpPhase)),
                        id: `ph_${Date.now()}`,
                        name: `${abpForm.phases.length + 1}. Fase`,
                      };
                      setAbpForm({ ...abpForm, phases: [...abpForm.phases, cloned] });
                      setActivePhaseIdx(abpForm.phases.length);
                    }}
                    className="px-2 py-1 rounded-lg border border-white/15 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                  >
                    + Fase
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (activePhaseIdx >= abpForm.phases.length - 1) setActivePhaseIdx(0);
                    setAbpPlaying((p) => !p);
                  }}
                  className="px-3 py-1 rounded-lg bg-[#2E8B6D] text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  {abpPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{abpPlaying ? 'Pausar' : 'Animar'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAbpPlaying(false);
                    setActivePhaseIdx(0);
                    setAbpInterpT(0);
                  }}
                  className="p-1.5 rounded-lg border border-white/10 text-slate-300 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {canManage && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                {[
                  { id: 'move', label: 'Mover Fichas' },
                  { id: 'run', label: 'Flecha Desmarque' },
                  { id: 'pass', label: 'Trayectoria Balón' },
                  { id: 'block', label: 'Bloqueo' },
                  { id: 'clearance', label: 'Despeje' },
                  { id: 'second_ball', label: '2° Jugada' },
                ].map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => setAbpDrawKind(tool.id as typeof abpDrawKind)}
                    className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                      abpDrawKind === tool.id
                        ? 'border-[#3B7DDD] bg-[#182338] text-white font-semibold'
                        : 'border-white/10 bg-[#0B0F17] text-slate-400'
                    }`}
                  >
                    {tool.label}
                  </button>
                ))}
                {activeAbpPhase.arrows.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const phases = [...abpForm.phases];
                      phases[activePhaseIdx] = { ...activeAbpPhase, arrows: [] };
                      setAbpForm({ ...abpForm, phases });
                    }}
                    className="px-2 py-1 rounded-lg border border-rose-500/30 text-rose-300 cursor-pointer ml-auto"
                  >
                    Borrar flechas fase
                  </button>
                )}
              </div>
            )}

            {/* Attacking Half / Pitch Canvas */}
            <div className="rounded-2xl overflow-hidden border border-white/[0.1] bg-[#0d2d1b]">
              <svg
                ref={svgBoardRef}
                viewBox="0 0 100 64"
                onPointerDown={(e) => {
                  if (!canManage || abpPlaying || abpDrawKind === 'move') return;
                  setDraftArrowStart(toBoardPercent(e));
                }}
                onPointerMove={(e) => {
                  if (!draggingTokenId || !canManage || abpPlaying) return;
                  const pt = toBoardPercent(e);
                  const phases = [...abpForm.phases];
                  phases[activePhaseIdx] = {
                    ...activeAbpPhase,
                    tokens: activeAbpPhase.tokens.map((t) =>
                      t.id === draggingTokenId ? { ...t, x: pt.x, y: pt.y } : t
                    ),
                  };
                  setAbpForm({ ...abpForm, phases });
                }}
                onPointerUp={(e) => {
                  setDraggingTokenId(null);
                  if (draftArrowStart && abpDrawKind !== 'move') {
                    const end = toBoardPercent(e);
                    if (Math.hypot(end.x - draftArrowStart.x, end.y - draftArrowStart.y) > 2) {
                      const colorMap: Record<SetPieceArrow['kind'], string> = {
                        run: '#2E8B6D',
                        pass: '#3B7DDD',
                        block: '#C68A32',
                        clearance: '#F8FAFC',
                        second_ball: '#C83246',
                      };
                      const phases = [...abpForm.phases];
                      phases[activePhaseIdx] = {
                        ...activeAbpPhase,
                        arrows: [
                          ...activeAbpPhase.arrows,
                          {
                            id: `ar_${Date.now()}`,
                            kind: abpDrawKind,
                            color: colorMap[abpDrawKind],
                            x1: draftArrowStart.x,
                            y1: draftArrowStart.y,
                            x2: end.x,
                            y2: end.y,
                          },
                        ],
                      };
                      setAbpForm({ ...abpForm, phases });
                    }
                    setDraftArrowStart(null);
                  }
                }}
                className="w-full block select-none"
              >
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <rect key={i} x={i * 12.5} y={0} width={12.5} height={64} fill={i % 2 === 0 ? '#144428' : '#184f2f'} />
                ))}
                <rect x={2} y={2} width={96} height={60} fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />
                <line x1={50} y1={2} x2={50} y2={62} stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />
                <circle cx={50} cy={32} r={8.5} fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />
                <rect x={2} y={14} width={15} height={36} fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />
                <rect x={83} y={14} width={15} height={36} fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />
                <rect x={2} y={23} width={5.5} height={18} fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />
                <rect x={92.5} y={23} width={5.5} height={18} fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />

                {activeAbpPhase.arrows.map((ar) => (
                  <g key={ar.id}>
                    <line
                      x1={ar.x1}
                      y1={(ar.y1 / 100) * 64}
                      x2={ar.x2}
                      y2={(ar.y2 / 100) * 64}
                      stroke={ar.color}
                      strokeWidth="0.7"
                      strokeDasharray={ar.kind === 'pass' || ar.kind === 'second_ball' ? '1.6 1' : undefined}
                    />
                    <circle cx={ar.x2} cy={(ar.y2 / 100) * 64} r="0.9" fill={ar.color} />
                  </g>
                ))}

                {renderedAbpTokens.map((tok) => {
                  const py = (tok.y / 100) * 64;
                  const fill =
                    tok.team === 'home' ? '#C83246' : tok.team === 'away' ? '#3B7DDD' : '#F8FAFC';
                  return (
                    <g
                      key={tok.id}
                      onPointerDown={(e) => {
                        if (!canManage || abpDrawKind !== 'move' || abpPlaying) return;
                        e.stopPropagation();
                        setDraggingTokenId(tok.id);
                      }}
                      className={abpDrawKind === 'move' ? 'cursor-grab active:cursor-grabbing' : ''}
                    >
                      <circle
                        cx={tok.x}
                        cy={py}
                        r={tok.team === 'ball' ? 1.7 : 2.5}
                        fill={fill}
                        stroke={tok.team === 'ball' ? '#0f172a' : '#ffffff'}
                        strokeWidth="0.5"
                      />
                      {tok.team !== 'ball' && (
                        <text
                          x={tok.x}
                          y={py + 0.85}
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="2.1"
                          fontWeight="700"
                          fontFamily="monospace"
                        >
                          {tok.label}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            <p className="text-xs text-slate-300">
              Nota de Fase: <span className="text-slate-400">{activeAbpPhase.note}</span>
            </p>
          </div>

          {/* Right Form Details & Linked Clips */}
          <div className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#111722] p-4 space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                disabled={!canManage}
                value={abpForm.title}
                onChange={(e) => setAbpForm({ ...abpForm, title: e.target.value })}
                placeholder="Nombre de la jugada ABP"
                className="col-span-2 px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white font-semibold"
              />
              <select
                disabled={!canManage}
                value={abpForm.category}
                onChange={(e) => setAbpForm({ ...abpForm, category: e.target.value as SetPieceCategory })}
                className="px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white"
              >
                {SET_PIECE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                disabled={!canManage}
                value={abpForm.side}
                onChange={(e) => setAbpForm({ ...abpForm, side: e.target.value as VideoLabSetPieceRoutine['side'] })}
                className="px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/10 text-white"
              >
                <option value="Propio">A Favor (Propio)</option>
                <option value="Rival">En Contra (Rival)</option>
              </select>
            </div>

            {[
              ['blocksDetail', 'Bloqueos / Pantallas'],
              ['runsDetail', 'Desmarques y Zonas de Caída'],
              ['clearancesDetail', 'Despejes y Responsabilidades'],
              ['secondBallsDetail', 'Vigilancias & Segundas Jugadas'],
            ].map(([field, label]) => (
              <div key={field}>
                <label className="block text-[11px] text-slate-400 mb-1">{label}</label>
                <textarea
                  rows={2}
                  disabled={!canManage}
                  value={abpForm[field as keyof VideoLabSetPieceRoutine] as string}
                  onChange={(e) => setAbpForm({ ...abpForm, [field]: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-xl bg-[#0B0F17] border border-white/10 text-white resize-none"
                />
              </div>
            ))}

            <div className="space-y-1.5">
              <p className="text-[11px] font-mono uppercase text-slate-400">Videos / Clips Reales Vinculados</p>
              <div className="space-y-1 max-h-36 overflow-y-auto">
                {videoClips.map((c) => {
                  const linked = abpForm.linkedClipIds.includes(c.id);
                  return (
                    <div key={c.id} className="px-2.5 py-1.5 rounded-lg border border-white/[0.08] bg-[#0B0F17] flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 truncate cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={!canManage}
                          checked={linked}
                          onChange={() =>
                            setAbpForm({
                              ...abpForm,
                              linkedClipIds: linked
                                ? abpForm.linkedClipIds.filter((id) => id !== c.id)
                                : [...abpForm.linkedClipIds, c.id],
                            })
                          }
                          className="accent-[#735EC2]"
                        />
                        <span className="truncate text-white">{c.title || c.tag}</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => onJumpToClip(c)}
                        className="p-1 rounded bg-[#C83246] text-white cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/[0.08]">
              {canManage && setPieces.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeleteSetPiece(abpForm.id)}
                  className="p-2 rounded-xl border border-rose-500/30 text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  onGenerateReport({
                    kind: 'pelota_parada',
                    title: `Informe ABP · ${abpForm.title}`,
                    summary: `${abpForm.category} (${abpForm.side}). Bloqueos: ${abpForm.blocksDetail}. Desmarques: ${abpForm.runsDetail}`,
                    conclusions: `Despejes: ${abpForm.clearancesDetail}. 2° Jugadas: ${abpForm.secondBallsDetail}`,
                    clipIds: abpForm.linkedClipIds,
                  })
                }
                className="px-3 py-1.5 rounded-xl border border-white/15 bg-[#161E2E] text-white cursor-pointer"
              >
                Informe ABP PDF
              </button>
              {canManage && (
                <button
                  type="button"
                  onClick={() => {
                    onSaveSetPiece({ ...abpForm, updatedAtISO: new Date().toISOString() });
                    onNotify('Rutina de Pelota Parada guardada.');
                  }}
                  className="px-4 py-1.5 rounded-xl bg-[#735EC2] text-white font-semibold cursor-pointer"
                >
                  Guardar Rutina
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
