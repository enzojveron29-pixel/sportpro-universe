import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Dumbbell,
  Layers,
  Link2,
  Plus,
  Trash2,
} from 'lucide-react';
import { ExerciseCatalogItem } from '../../../lib/planningUtils';
import {
  ExerciseRoleCapabilities,
  ExerciseVariantLink,
} from '../../../lib/exerciseLibraryUtils';
import { CrimsonSectionBanner, resolveSportCardVisual } from '../shared/NeonArenaCard';

interface ExerciseVariantsMapTabProps {
  isDark: boolean;
  institutionId: string;
  exercises: ExerciseCatalogItem[];
  variants: ExerciseVariantLink[];
  capabilities: ExerciseRoleCapabilities;
  onCreateLinkedVariant: (parent: ExerciseCatalogItem) => void;
  onSaveVariants: (next: ExerciseVariantLink[]) => void;
  onInspectExercise: (ex: ExerciseCatalogItem) => void;
}

export const ExerciseVariantsMapTab: React.FC<ExerciseVariantsMapTabProps> = ({
  isDark,
  institutionId,
  exercises,
  variants,
  capabilities,
  onCreateLinkedVariant,
  onSaveVariants,
  onInspectExercise,
}) => {
  const [selectedRootId, setSelectedRootId] = useState<string>(exercises[0]?.id || '');
  const [linkTargetId, setLinkTargetId] = useState<string>(exercises[1]?.id || '');
  const [relationLabel, setRelationLabel] = useState('Unilateral / Carga alternativa');

  const rootExercise = exercises.find((e) => e.id === selectedRootId) || exercises[0] || null;

  const connectedVariants = useMemo(() => {
    if (!rootExercise) return [];
    return variants
      .filter(
        (v) =>
          v.parentExerciseId === rootExercise.id || v.variantExerciseId === rootExercise.id
      )
      .map((v) => {
        const otherId =
          v.parentExerciseId === rootExercise.id ? v.variantExerciseId : v.parentExerciseId;
        return {
          link: v,
          exercise: exercises.find((e) => e.id === otherId) || null,
        };
      });
  }, [rootExercise, variants, exercises]);

  const handleLinkExisting = () => {
    if (!rootExercise || !linkTargetId || linkTargetId === rootExercise.id) return;
    const already = variants.some(
      (v) =>
        (v.parentExerciseId === rootExercise.id && v.variantExerciseId === linkTargetId) ||
        (v.variantExerciseId === rootExercise.id && v.parentExerciseId === linkTargetId)
    );
    if (already) return;
    const newLink: ExerciseVariantLink = {
      id: `${institutionId}_var_${Date.now()}`,
      institutionId,
      parentExerciseId: rootExercise.id,
      variantExerciseId: linkTargetId,
      relationLabel: relationLabel.trim() || 'Variante técnica',
      notes: `Vínculo bidireccional entre ${rootExercise.code} y variante seleccionada.`,
      createdAtISO: new Date().toISOString(),
    };
    onSaveVariants([...variants, newLink]);
  };

  const handleRemoveLink = (linkId: string) => {
    onSaveVariants(variants.filter((v) => v.id !== linkId));
  };

  const cardCls = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100 shadow-[var(--sp-card-shadow)]'
    : 'bg-white border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]';
  const boxCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100'
    : 'bg-slate-50 border-slate-200/80 text-slate-900';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-1.5 text-xs text-slate-100 focus:border-rose-500 focus:outline-none'
    : 'w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-rose-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  return (
    <div className="space-y-4">
      {/* Header Controls */}
      <div className={`space-y-3 rounded-2xl border p-4 ${cardCls}`}>
        <CrimsonSectionBanner
          title="Mapa Visual de Variantes y Familias Técnicas"
          subtitle="Cada variante posee ficha técnica, multimedia, equipamiento y parámetros propios."
          icon={<Layers className="h-4 w-4" />}
          helpId="ejercicios.variantes"
          rightSlot={
            rootExercise && !capabilities.isAthleteViewOnly ? (
              <button
                type="button"
                onClick={() => onCreateLinkedVariant(rootExercise)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-black/30 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-black/50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Crear Nueva Variante de "{rootExercise.code}"
              </button>
            ) : undefined
          }
        />

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <label className="mb-1 block text-xs font-semibold">Ejercicio Raíz / Original</label>
            <select
              value={rootExercise?.id || ''}
              onChange={(e) => setSelectedRootId(e.target.value)}
              className={inputCls}
            >
              {exercises.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.code} · {ex.name}
                </option>
              ))}
            </select>
          </div>

          {!capabilities.isAthleteViewOnly && (
            <>
              <div className="md:col-span-4">
                <label className="mb-1 block text-xs font-semibold">Vincular Ejercicio Existente como Variante</label>
                <select
                  value={linkTargetId}
                  onChange={(e) => setLinkTargetId(e.target.value)}
                  className={inputCls}
                >
                  {exercises
                    .filter((e) => e.id !== rootExercise?.id)
                    .map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.code} · {ex.name}
                      </option>
                    ))}
                </select>
              </div>
              <div className="md:col-span-4">
                <label className="mb-1 block text-xs font-semibold">Tipo de Relación</label>
                <div className="flex gap-2">
                  <input
                    value={relationLabel}
                    onChange={(e) => setRelationLabel(e.target.value)}
                    placeholder="Ej. Unilateral / Sin impacto / Con banda"
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={handleLinkExisting}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-violet-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-violet-400"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    Vincular
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Visual Relationship Map Canvas */}
      {rootExercise && (
        <div className={`rounded-2xl border p-6 ${cardCls}`}>
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            {/* Root Node */}
            <div className="lg:col-span-4">
              <div
                style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
                className="sp-neon-card p-4"
              >
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="font-bold text-rose-500">{rootExercise.code} · ORIGINAL</span>
                  <Dumbbell className="h-4 w-4 text-rose-500" />
                </div>
                <h4 className="mt-1.5 font-display text-base font-bold">{rootExercise.name}</h4>
                <p className={`mt-1 text-xs ${mutedCls}`}>
                  {rootExercise.muscleGroup} · {rootExercise.equipment}
                </p>
                <p className="mt-2 font-mono text-xs font-semibold">
                  {rootExercise.recommendedParams?.sets ?? 4}x
                  {rootExercise.recommendedParams?.reps || rootExercise.targetMetric}
                </p>
                <button
                  type="button"
                  onClick={() => onInspectExercise(rootExercise)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                >
                  Abrir Ficha Original
                </button>
              </div>
            </div>

            {/* Connector Arrow Column */}
            <div className="hidden items-center justify-center lg:col-span-1 lg:flex">
              <div className="flex flex-col items-center gap-1 text-violet-400">
                <ArrowRight className="h-7 w-7" />
                <span className="font-mono text-[10px] font-bold">VARIANTES</span>
              </div>
            </div>

            {/* Linked Variants + Inline Textual Variants */}
            <div className="space-y-3 lg:col-span-7">
              {connectedVariants.length === 0 ? (
                <div className={`rounded-2xl border border-dashed p-5 text-center ${boxCls}`}>
                  <Layers className="mx-auto mb-2 h-6 w-6 text-violet-400" />
                  <p className="text-xs font-semibold">
                    Aún no hay fichas de variantes enlazadas en el mapa para {rootExercise.code}.
                  </p>
                  <p className={`mt-1 text-[11px] ${mutedCls}`}>
                    Variantes textuales registradas en ficha: {(rootExercise.variants || []).join(' · ') || 'Ninguna'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {connectedVariants.map(({ link, exercise: vx }, vIdx) => {
                    const accentHex = resolveSportCardVisual(
                      vx?.discipline || vx?.blockType || link.relationLabel,
                      '#735EC2',
                      vIdx
                    ).accentHex;
                    return (
                    <div
                      key={link.id}
                      style={{ '--neon-accent': accentHex } as React.CSSProperties}
                      className="group sp-neon-card p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span
                            className="rounded px-2 py-0.5 font-mono text-[10px] font-bold"
                            style={{ backgroundColor: `${accentHex}22`, color: accentHex }}
                          >
                            {link.relationLabel}
                          </span>
                          <p className="mt-1.5 font-display text-sm font-bold">
                            {vx ? vx.name : 'Ejercicio eliminado'}
                          </p>
                          {vx && (
                            <p className={`mt-0.5 text-[11px] ${mutedCls}`}>
                              {vx.code} · {vx.equipment} · {vx.recommendedParams?.reps || vx.targetMetric}
                            </p>
                          )}
                        </div>
                        {!capabilities.isAthleteViewOnly && (
                          <button
                            type="button"
                            onClick={() => handleRemoveLink(link.id)}
                            className="rounded-lg p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                            title="Desvincular variante"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      {vx && (
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => onInspectExercise(vx)}
                              className="rounded-xl border border-violet-500/40 bg-violet-500/10 px-3 py-1 text-[11px] font-bold text-violet-300 hover:bg-violet-500/20 cursor-pointer"
                            >
                              Ver Ficha
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedRootId(vx.id)}
                              className="rounded-xl border border-[var(--sp-border)] px-3 py-1 text-[11px] font-semibold hover:border-rose-500 cursor-pointer"
                            >
                              Explorar
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => onInspectExercise(vx)}
                            style={{ '--neon-accent': accentHex } as React.CSSProperties}
                            className="sp-neon-arrow-btn h-7 w-7 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
                            title="Abrir variante"
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
