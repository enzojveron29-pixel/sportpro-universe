import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Film,
  Image as ImageIcon,
  Loader2,
  ScanEye,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  ExerciseCatalogItem,
  SPORTS_DISCIPLINES_CATALOG,
} from '../../../lib/planningUtils';
import { buildFreeExerciseProposal } from '../../../lib/freeLocalAssistantEngine';
import {
  analyzeExerciseVideo,
  isLikelyImageUrl,
} from '../../../lib/exerciseVideoAnalyzer';

export interface ExerciseAIProposalPayload {
  headline: string;
  analysis: string;
  suggestedSheet?: {
    name?: string;
    nameEn?: string;
    discipline?: string;
    category?: string;
    exerciseType?: string;
    primaryObjective?: string;
    secondaryObjectives?: string[];
    difficulty?: string;
    muscleGroup?: string;
    primaryMuscles?: string[];
    secondaryMuscles?: string[];
    equipment?: string;
    movementPattern?: string;
    laterality?: string;
    isBodyweight?: boolean;
    description?: string;
    initialPosition?: string;
    stepByStep?: string[];
    breathing?: string;
    commonErrors?: string[];
    technicalRecommendations?: string;
    precautions?: string;
    recommendedSets?: number;
    recommendedReps?: string;
    recommendedLoad?: string;
    recommendedRest?: string;
    recommendedRpe?: number;
    recommendedRir?: number;
    recommendedTempo?: string;
  };
  suggestedCategories?: string[];
  suggestedTags?: string[];
  potentialDuplicates?: Array<{
    pairLabel: string;
    reason: string;
    recommendation: string;
  }>;
  proposedVariants?: Array<{
    name: string;
    nameEn?: string;
    relationLabel: string;
    equipment?: string;
    description?: string;
  }>;
  proposedProgressions?: Array<{
    level: string;
    exerciseName: string;
    requirement: string;
    objective: string;
  }>;
  recommendations: string[];
}

interface ExerciseAIAssistantModalProps {
  isOpen: boolean;
  isDark: boolean;
  institutionName: string;
  userKey: string;
  exercises: ExerciseCatalogItem[];
  targetDraft: ExerciseCatalogItem | null;
  onClose: () => void;
  onApplySuggestedSheet: (
    sheet: NonNullable<ExerciseAIProposalPayload['suggestedSheet']>,
    extra?: { tags?: string[]; videoUrl?: string; imageUrl?: string; file?: File }
  ) => void | Promise<void>;
  onApplyCategoriesAndTags: (categories: string[], tags: string[]) => void;
  onCreateProposedVariants: (
    variants: NonNullable<ExerciseAIProposalPayload['proposedVariants']>
  ) => void;
}

const AI_ACTIONS = [
  { id: 'complete_sheet', label: 'Completar ficha técnica completa' },
  { id: 'draft_description', label: 'Redactar descripción, pasos y objetivos' },
  { id: 'identify_muscles', label: 'Identificar músculos principales/sec.' },
  { id: 'propose_variants', label: 'Proponer variantes técnicas' },
  { id: 'suggest_progressions', label: 'Sugerir árbol de progresiones' },
  { id: 'propose_categories', label: 'Proponer categorías ordenadas' },
  { id: 'suggest_tags', label: 'Sugerir etiquetas inteligentes' },
  { id: 'detect_duplicates', label: 'Detectar posibles duplicados' },
  { id: 'organize_library', label: 'Organizar biblioteca completa' },
];

export const ExerciseAIAssistantModal: React.FC<ExerciseAIAssistantModalProps> = ({
  isOpen,
  isDark,
  institutionName,
  userKey,
  exercises,
  targetDraft,
  onClose,
  onApplySuggestedSheet,
  onApplyCategoriesAndTags,
  onCreateProposedVariants,
}) => {
  const [action, setAction] = useState('complete_sheet');
  const [sport, setSport] = useState(targetDraft?.discipline || 'Multi-deporte');
  const [prompt, setPrompt] = useState(targetDraft?.name || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [proposal, setProposal] = useState<ExerciseAIProposalPayload | null>(null);
  const [proposalSource, setProposalSource] = useState<'local' | 'video' | 'image' | null>(null);
  const [appliedBanner, setAppliedBanner] = useState('');

  // Video & image analysis state
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrlInput, setVideoUrlInput] = useState(targetDraft?.videoUrl || '');
  const [videoAnalyzing, setVideoAnalyzing] = useState(false);
  const [videoStatus, setVideoStatus] = useState('');
  const [capturedFrames, setCapturedFrames] = useState<string[]>([]);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  const selectedIsImage = videoFile
    ? videoFile.type.startsWith('image/')
    : isLikelyImageUrl(videoUrlInput);

  useEffect(() => {
    if (!isOpen) return;
    setSport(targetDraft?.discipline || 'Multi-deporte');
    setPrompt(targetDraft?.name || '');
    setVideoUrlInput(targetDraft?.videoUrl || targetDraft?.imageUrl || '');
    setError('');
    setAppliedBanner('');
    setVideoStatus('');
    setCapturedFrames([]);
    setVideoFile(null);
  }, [isOpen, targetDraft?.id]);

  if (!isOpen) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setAppliedBanner('');
    const videoFileHint = videoFile ? videoFile.name.replace(/\.[^.]+$/, '') : '';
    const effectivePrompt =
      prompt.trim() ||
      videoFileHint ||
      targetDraft?.name ||
      `Ejercicio técnico de ${sport}`;
    const libraryContext = JSON.stringify(
      exercises.slice(0, 35).map((ex) => ({
        code: ex.code,
        name: ex.name,
        sport: ex.discipline,
        muscleGroup: ex.muscleGroup,
        equipment: ex.equipment,
      }))
    );
    try {
      const res = await fetch('/api/ai/exercise-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          sport,
          institutionName,
          userKey,
          prompt: effectivePrompt,
          libraryContext,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.proposal) {
        setProposal(
          buildFreeExerciseProposal({
            action,
            sport,
            institutionName,
            prompt: effectivePrompt,
            libraryContext,
          })
        );
      } else {
        setProposal(data.proposal as ExerciseAIProposalPayload);
      }
      setProposalSource('local');
    } catch {
      setProposal(
        buildFreeExerciseProposal({
          action,
          sport,
          institutionName,
          prompt: effectivePrompt,
          libraryContext,
        })
      );
      setProposalSource('local');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeVideo = async () => {
    const trimmedUrl = videoUrlInput.trim();
    if (!videoFile && !trimmedUrl) {
      setError('Importa un video o imagen, o pega una URL para analizar.');
      return;
    }
    const isImageTarget = videoFile
      ? videoFile.type.startsWith('image/')
      : isLikelyImageUrl(trimmedUrl);
    setVideoAnalyzing(true);
    setError('');
    setAppliedBanner('');
    setCapturedFrames([]);
    setVideoStatus(isImageTarget ? 'Preparando análisis de imagen...' : 'Preparando análisis de video...');
    try {
      const result = await analyzeExerciseVideo({
        file: videoFile,
        videoUrl: !isImageTarget && trimmedUrl ? trimmedUrl : undefined,
        imageUrl: isImageTarget && trimmedUrl ? trimmedUrl : undefined,
        mediaType: isImageTarget ? 'image' : 'video',
        videoTitle: videoFile?.name,
        sport,
        userHint: prompt.trim() || undefined,
        institutionName,
        onStatus: (msg, framesPreview) => {
          setVideoStatus(msg);
          if (framesPreview && framesPreview.length > 0) {
            setCapturedFrames(framesPreview);
          }
        },
      });
      setProposal(result.proposal);
      setProposalSource(result.mediaAnalyzedType === 'image' ? 'image' : 'video');
      setCapturedFrames(result.capturedFrames);
      if (result.proposal.suggestedSheet?.name && !prompt.trim()) {
        setPrompt(result.proposal.suggestedSheet.name);
      }
      setVideoStatus(
        result.mediaAnalyzedType === 'image'
          ? result.framesAnalyzed > 0
            ? 'Análisis de imagen completado.'
            : 'Análisis completado a partir de los metadatos de la imagen.'
          : result.framesAnalyzed > 0
          ? `Análisis completado sobre ${result.framesAnalyzed} fotogramas clave.`
          : 'Análisis completado a partir de los metadatos del enlace.'
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'No se pudo analizar el archivo. Verifica tu conexión o configuración.';
      setError(message);
      setVideoStatus('');
    } finally {
      setVideoAnalyzing(false);
    }
  };

  const modalBg = isDark
    ? 'bg-[#121722] border-white/[0.12] text-slate-100'
    : 'bg-white border-slate-200/80 text-slate-900';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-2 text-xs text-slate-100 focus:border-rose-500 focus:outline-none'
    : 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-rose-500 focus:outline-none';
  const boxCls = isDark
    ? 'rounded-xl border border-white/[0.08] bg-[#0B0E14] p-4'
    : 'rounded-xl border border-slate-200/80 bg-slate-50 p-4';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';
  const subCardCls = isDark
    ? 'rounded-lg border border-white/[0.07] bg-[#121722] p-3'
    : 'rounded-lg border border-slate-200 bg-white p-3';
  const sheet = proposal?.suggestedSheet;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
      <div
        className={`flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${modalBg}`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between border-b px-6 py-4 ${
            isDark ? 'border-slate-800/70' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">Asistente de Biblioteca de Ejercicios</h3>
              <p className={`text-xs ${mutedCls}`}>
                Automatiza título, descripción de ejecución, técnica, objetivos y prescripción — o analiza un video o imagen importada.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden font-mono text-[11px] text-emerald-400 sm:inline">
              {proposalSource === 'image'
                ? 'Análisis de Imagen'
                : proposalSource === 'video'
                ? 'Análisis Multimodal'
                : 'Motor Local Gratuito'}
            </span>
            <button
              type="button"
              onClick={onClose}
              className={`rounded-xl p-2 cursor-pointer ${
                isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
              }`}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Form + Video Analyzer */}
        <form
          onSubmit={handleGenerate}
          className={`space-y-3 border-b p-5 text-xs ${
            isDark ? 'border-slate-800/70' : 'border-slate-200'
          }`}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold">Acción Especializada</label>
              <select value={action} onChange={(e) => setAction(e.target.value)} className={inputCls}>
                {AI_ACTIONS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Deporte Foco</label>
              <select value={sport} onChange={(e) => setSport(e.target.value)} className={inputCls}>
                {SPORTS_DISCIPLINES_CATALOG.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ej. Peso muerto rumano unilateral con mancuerna, enfoque prevención isquiosural..."
              className={`${inputCls} flex-1 min-w-[220px]`}
            />
            <button
              type="submit"
              disabled={loading || videoAnalyzing}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 font-bold text-white hover:bg-rose-600 disabled:opacity-50 cursor-pointer"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {loading ? 'Generando...' : 'Generar Ficha Local'}
            </button>
          </div>

          {/* Import / Link Video or Image for Automatic Analysis */}
          <div
            className={`rounded-xl border p-3 ${
              isDark ? 'border-sky-500/25 bg-sky-500/5' : 'border-sky-200 bg-sky-50/70'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold text-sky-500">
                {selectedIsImage ? <ImageIcon className="h-4 w-4" /> : <Film className="h-4 w-4" />}
                <span>Analizar Video o Imagen para Autocompletar el Ejercicio</span>
              </div>
              <input
                ref={videoInputRef}
                type="file"
                accept="video/*,image/*"
                className="hidden"
                onChange={(e) => {
                  const chosen = e.target.files?.[0] || null;
                  setVideoFile(chosen);
                  setError('');
                  setVideoStatus(
                    chosen
                      ? `${chosen.type.startsWith('image/') ? 'Imagen' : 'Video'} listo: ${chosen.name}`
                      : ''
                  );
                }}
              />
              <button
                type="button"
                onClick={() => videoInputRef.current?.click()}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                  isDark
                    ? 'border-sky-500/40 bg-[#0B0E14] text-sky-300 hover:bg-sky-500/15'
                    : 'border-sky-300 bg-white text-sky-700 hover:bg-sky-100'
                }`}
              >
                <Upload className="h-3.5 w-3.5" />
                {videoFile ? 'Cambiar Archivo' : 'Importar Video / Imagen'}
              </button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                value={videoUrlInput}
                onChange={(e) => setVideoUrlInput(e.target.value)}
                placeholder="O pega URL de video (MP4 / YouTube / Vimeo) o imagen (JPG / PNG / WEBP)..."
                className={`${inputCls} flex-1 min-w-[220px]`}
              />
              <button
                type="button"
                onClick={handleAnalyzeVideo}
                disabled={videoAnalyzing || loading || (!videoFile && !videoUrlInput.trim())}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 font-bold text-slate-950 hover:bg-sky-400 disabled:opacity-50 cursor-pointer"
              >
                {videoAnalyzing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ScanEye className="h-4 w-4" />
                )}
                {videoAnalyzing
                  ? selectedIsImage
                    ? 'Analizando Imagen...'
                    : 'Analizando Video...'
                  : selectedIsImage
                  ? 'Analizar Imagen'
                  : videoFile || videoUrlInput.trim()
                  ? 'Analizar Video'
                  : 'Analizar Video / Imagen'}
              </button>
            </div>
            {videoFile && (
              <div className="mt-1.5 flex items-center justify-between text-[11px]">
                <span className="truncate font-medium text-sky-400">
                  {videoFile.type.startsWith('image/') ? 'Imagen seleccionada' : 'Archivo seleccionado'}:{' '}
                  {videoFile.name} ({(videoFile.size / (1024 * 1024)).toFixed(2)} MB)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setVideoFile(null);
                    setCapturedFrames([]);
                    setVideoStatus('');
                  }}
                  className="ml-2 text-slate-400 hover:text-rose-400 cursor-pointer"
                >
                  Quitar
                </button>
              </div>
            )}
            {videoStatus && (
              <p className={`mt-1.5 text-[11px] font-medium ${mutedCls}`}>{videoStatus}</p>
            )}
            {capturedFrames.length > 0 && (
              <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                {capturedFrames.map((frame, i) => (
                  <img
                    key={i}
                    src={frame}
                    alt={capturedFrames.length === 1 ? 'Imagen analizada' : `Fotograma ${i + 1}`}
                    className={`shrink-0 rounded-lg border border-sky-500/30 object-cover ${
                      capturedFrames.length === 1 ? 'h-20 w-36' : 'h-14 w-24'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-2.5 text-[11px] font-semibold text-rose-400">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {appliedBanner && (
            <p className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              {appliedBanner}
            </p>
          )}
        </form>

        {/* Results */}
        <div className="flex-1 space-y-4 overflow-y-auto p-6 text-xs">
          {!proposal ? (
            <div className={`py-10 text-center ${mutedCls}`}>
              <p className="font-semibold">
                Describe el ejercicio arriba o importa un video para obtener automáticamente:
              </p>
              <p className="mt-1">
                Título ES/EN, cómo se realiza, posición inicial, paso a paso, respiración, errores frecuentes, objetivos generales y específicos, músculos, equipamiento y prescripción.
              </p>
            </div>
          ) : (
            <>
              <div className={boxCls}>
                <h4 className="text-sm font-bold text-rose-500">{proposal.headline}</h4>
                <p className="mt-1.5 leading-relaxed">{proposal.analysis}</p>
                {proposal.recommendations?.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-4">
                    {proposal.recommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                )}
              </div>

              {sheet && sheet.name && (
                <div className={`${boxCls} space-y-3`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/30 pb-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                        Ficha Técnica Propuesta
                      </p>
                      <h5 className="mt-0.5 text-base font-extrabold">{sheet.name}</h5>
                      {sheet.nameEn && (
                        <p className={`text-xs italic ${mutedCls}`}>{sheet.nameEn}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const trimmed = videoUrlInput.trim();
                        const isImg = isLikelyImageUrl(trimmed);
                        try {
                          await onApplySuggestedSheet(sheet, {
                            tags: proposal.suggestedTags,
                            videoUrl: !videoFile && !isImg && trimmed ? trimmed : undefined,
                            imageUrl: !videoFile && isImg && trimmed ? trimmed : undefined,
                            file: videoFile || undefined,
                          });
                          setAppliedBanner('Ficha técnica y archivo guardados en la biblioteca.');
                          setError('');
                        } catch (err) {
                          setError(err instanceof Error ? err.message : 'No se pudo guardar el archivo adjunto.');
                        }
                      }}
                      className="rounded-xl bg-emerald-500 px-4 py-2 font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                    >
                      Confirmar y Crear Ejercicio
                    </button>
                  </div>

                  {/* Quick metadata row */}
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    {[
                      sheet.discipline,
                      sheet.category,
                      sheet.exerciseType,
                      sheet.difficulty && `Nivel: ${sheet.difficulty}`,
                      sheet.laterality,
                      sheet.equipment && `Material: ${sheet.equipment}`,
                    ]
                      .filter(Boolean)
                      .map((meta, idx) => (
                        <span
                          key={idx}
                          className={`rounded-md border px-2 py-0.5 font-semibold ${
                            isDark ? 'border-white/[0.12] bg-white/[0.04]' : 'border-slate-300 bg-white'
                          }`}
                        >
                          {meta}
                        </span>
                      ))}
                  </div>

                  {/* How to perform */}
                  {sheet.description && (
                    <div className={subCardCls}>
                      <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-sky-400">
                        Cómo se realiza el ejercicio
                      </p>
                      <p className="leading-relaxed">{sheet.description}</p>
                    </div>
                  )}

                  {/* Objectives */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {sheet.primaryObjective && (
                      <div className={subCardCls}>
                        <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                          Objetivo General
                        </p>
                        <p className="font-semibold">{sheet.primaryObjective}</p>
                      </div>
                    )}
                    {sheet.secondaryObjectives && sheet.secondaryObjectives.length > 0 && (
                      <div className={subCardCls}>
                        <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                          Objetivos Específicos
                        </p>
                        <ul className="list-disc space-y-0.5 pl-4">
                          {sheet.secondaryObjectives.map((obj, idx) => (
                            <li key={idx}>{obj}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Initial position & step by step */}
                  {(sheet.initialPosition || (sheet.stepByStep && sheet.stepByStep.length > 0)) && (
                    <div className={subCardCls}>
                      {sheet.initialPosition && (
                        <div className="mb-2">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                            Posición Inicial
                          </p>
                          <p className="mt-0.5 leading-relaxed">{sheet.initialPosition}</p>
                        </div>
                      )}
                      {sheet.stepByStep && sheet.stepByStep.length > 0 && (
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                            Técnica Paso a Paso
                          </p>
                          <ol className="mt-1 list-decimal space-y-1 pl-4 leading-relaxed">
                            {sheet.stepByStep.map((step, idx) => (
                              <li key={idx}>{step}</li>
                            ))}
                          </ol>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Breathing, errors & cues */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {sheet.breathing && (
                      <div className={subCardCls}>
                        <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-cyan-400">
                          Respiración
                        </p>
                        <p className="leading-relaxed">{sheet.breathing}</p>
                      </div>
                    )}
                    {sheet.commonErrors && sheet.commonErrors.length > 0 && (
                      <div className={subCardCls}>
                        <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-rose-400">
                          Errores Frecuentes a Evitar
                        </p>
                        <ul className="list-disc space-y-0.5 pl-4">
                          {sheet.commonErrors.map((errItem, idx) => (
                            <li key={idx}>{errItem}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {(sheet.technicalRecommendations || sheet.precautions) && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {sheet.technicalRecommendations && (
                        <div className={subCardCls}>
                          <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-violet-400">
                            Claves Técnicas del Entrenador
                          </p>
                          <p className="leading-relaxed">{sheet.technicalRecommendations}</p>
                        </div>
                      )}
                      {sheet.precautions && (
                        <div className={subCardCls}>
                          <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-orange-400">
                            Precauciones y Seguridad
                          </p>
                          <p className="leading-relaxed">{sheet.precautions}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Prescription */}
                  <div className={subCardCls}>
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-rose-400">
                      Prescripción Recomendada
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-7">
                      <div>
                        <span className={`block text-[10px] ${mutedCls}`}>Series</span>
                        <span className="font-mono font-bold">{sheet.recommendedSets ?? 3}</span>
                      </div>
                      <div>
                        <span className={`block text-[10px] ${mutedCls}`}>Reps / Tiempo</span>
                        <span className="font-mono font-bold">{sheet.recommendedReps || '8-10'}</span>
                      </div>
                      <div>
                        <span className={`block text-[10px] ${mutedCls}`}>Carga</span>
                        <span className="font-semibold">{sheet.recommendedLoad || 'Según RPE'}</span>
                      </div>
                      <div>
                        <span className={`block text-[10px] ${mutedCls}`}>Pausa</span>
                        <span className="font-mono font-bold">{sheet.recommendedRest || '60-90 s'}</span>
                      </div>
                      <div>
                        <span className={`block text-[10px] ${mutedCls}`}>Tempo</span>
                        <span className="font-mono font-bold">{sheet.recommendedTempo || '3-1-1-0'}</span>
                      </div>
                      <div>
                        <span className={`block text-[10px] ${mutedCls}`}>RPE</span>
                        <span className="font-mono font-bold">{sheet.recommendedRpe ?? 7}/10</span>
                      </div>
                      <div>
                        <span className={`block text-[10px] ${mutedCls}`}>RIR</span>
                        <span className="font-mono font-bold">{sheet.recommendedRir ?? 2}</span>
                      </div>
                    </div>
                  </div>

                  {/* Muscles & pattern */}
                  <div className="flex flex-wrap gap-x-6 gap-y-1 text-[11px]">
                    {sheet.primaryMuscles && sheet.primaryMuscles.length > 0 && (
                      <p>
                        <strong className={mutedCls}>Músculos principales:</strong>{' '}
                        {sheet.primaryMuscles.join(', ')}
                      </p>
                    )}
                    {sheet.secondaryMuscles && sheet.secondaryMuscles.length > 0 && (
                      <p>
                        <strong className={mutedCls}>Secundarios:</strong>{' '}
                        {sheet.secondaryMuscles.join(', ')}
                      </p>
                    )}
                    {sheet.movementPattern && (
                      <p>
                        <strong className={mutedCls}>Patrón:</strong> {sheet.movementPattern}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {((proposal.suggestedCategories && proposal.suggestedCategories.length > 0) ||
                (proposal.suggestedTags && proposal.suggestedTags.length > 0)) && (
                <div className={boxCls}>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold uppercase tracking-wider text-sky-400">
                      Categorías y Etiquetas Sugeridas
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onApplyCategoriesAndTags(
                          proposal.suggestedCategories || [],
                          proposal.suggestedTags || []
                        );
                        setAppliedBanner('Categorías y etiquetas incorporadas tras tu confirmación.');
                      }}
                      className="rounded-xl bg-sky-500 px-3 py-1.5 font-bold text-slate-950 cursor-pointer"
                    >
                      Confirmar y Guardar Categorías/Tags
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(proposal.suggestedCategories || []).map((c) => (
                      <span
                        key={c}
                        className="rounded border border-sky-500/40 px-2 py-0.5 font-semibold"
                      >
                        Cat: {c}
                      </span>
                    ))}
                    {(proposal.suggestedTags || []).map((t) => (
                      <span
                        key={t}
                        className="rounded border border-rose-500/40 px-2 py-0.5 font-semibold text-rose-500"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {proposal.potentialDuplicates && proposal.potentialDuplicates.length > 0 && (
                <div className={boxCls}>
                  <p className="mb-2 font-bold uppercase tracking-wider text-amber-400">
                    Posibles Duplicados Detectados ({proposal.potentialDuplicates.length})
                  </p>
                  <div className="space-y-2">
                    {proposal.potentialDuplicates.map((d, i) => (
                      <div key={i} className="rounded-lg border border-amber-500/30 p-2">
                        <p className="font-bold">{d.pairLabel}</p>
                        <p className={mutedCls}>{d.reason}</p>
                        <p className="mt-0.5 text-amber-300">{d.recommendation}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {proposal.proposedVariants && proposal.proposedVariants.length > 0 && (
                <div className={boxCls}>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold uppercase tracking-wider text-violet-400">
                      Variantes Propuestas ({proposal.proposedVariants.length})
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (!proposal.proposedVariants) return;
                        onCreateProposedVariants(proposal.proposedVariants);
                        setAppliedBanner('Variantes creadas y vinculadas tras tu confirmación.');
                      }}
                      className="rounded-xl bg-violet-500 px-3 py-1.5 font-bold text-white cursor-pointer"
                    >
                      Confirmar y Crear Variantes
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {proposal.proposedVariants.map((v, i) => (
                      <p key={i}>
                        <strong>{v.name}</strong> ({v.relationLabel}) — {v.description}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {proposal.proposedProgressions && proposal.proposedProgressions.length > 0 && (
                <div className={boxCls}>
                  <p className="mb-2 font-bold uppercase tracking-wider text-emerald-400">
                    Escalera de Progresiones Sugerida
                  </p>
                  <div className="space-y-1.5">
                    {proposal.proposedProgressions.map((pr, i) => (
                      <div key={i} className="rounded-lg border border-slate-800/70 p-2">
                        <span className="font-mono font-bold text-rose-500">{pr.level}:</span>{' '}
                        <strong>{pr.exerciseName}</strong> — Req: {pr.requirement}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
