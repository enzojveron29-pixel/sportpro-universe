import React, { useEffect } from 'react';
import { ArrowUpRight, GitCompareArrows, Timer, Users, X } from 'lucide-react';

export interface ComparableExercise {
  id: string;
  code?: string;
  name: string;
  subtitle?: string;
  category?: string;
  muscleGroup: string;
  primaryMuscles?: string;
  secondaryMuscles?: string;
  equipment: string;
  difficulty: string;
  movementPattern?: string;
  laterality?: string;
  prescription?: string;
  rpe?: number | string;
  tempo?: string;
  rest?: string;
  duration?: string;
  linkedUserNames?: string[];
  description?: string;
}

interface ExerciseCompareModalProps {
  isOpen: boolean;
  isDark: boolean;
  items: ComparableExercise[];
  onClose: () => void;
  onRemoveItem: (id: string) => void;
  onOpenPacer?: (item: ComparableExercise) => void;
  onInspect?: (id: string) => void;
}

export const ExerciseCompareModal: React.FC<ExerciseCompareModalProps> = ({
  isOpen,
  isDark,
  items,
  onClose,
  onRemoveItem,
  onOpenPacer,
  onInspect,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen || items.length === 0) return null;

  const modalBg = isDark
    ? 'bg-[#121722] border-white/[0.12] text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const rowBorder = isDark ? 'border-white/[0.08]' : 'border-slate-200';
  const labelCell = isDark ? 'bg-[#0B0E14] text-slate-400' : 'bg-slate-50 text-slate-600';

  const rows: Array<{ label: string; render: (item: ComparableExercise) => React.ReactNode }> = [
    { label: 'Categoría / Bloque', render: (it) => it.category || '—' },
    { label: 'Grupo muscular', render: (it) => it.muscleGroup || '—' },
    { label: 'Músculos principales', render: (it) => it.primaryMuscles || '—' },
    { label: 'Músculos secundarios', render: (it) => it.secondaryMuscles || '—' },
    { label: 'Dificultad', render: (it) => it.difficulty || '—' },
    { label: 'Equipamiento', render: (it) => it.equipment || 'Sin equipamiento' },
    { label: 'Patrón de movimiento', render: (it) => it.movementPattern || '—' },
    { label: 'Lateralidad', render: (it) => it.laterality || '—' },
    { label: 'Prescripción', render: (it) => <span className="font-mono font-bold text-rose-500">{it.prescription || '—'}</span> },
    { label: 'RPE / Intensidad', render: (it) => (it.rpe ? <span className="font-mono font-bold">{it.rpe}</span> : '—') },
    { label: 'Tempo', render: (it) => <span className="font-mono">{it.tempo || '—'}</span> },
    { label: 'Descanso', render: (it) => <span className="font-mono">{it.rest || '—'}</span> },
    { label: 'Duración', render: (it) => <span className="font-mono">{it.duration || '—'}</span> },
    {
      label: 'Personas vinculadas',
      render: (it) =>
        it.linkedUserNames && it.linkedUserNames.length > 0 ? (
          <span className="inline-flex flex-wrap items-center gap-1">
            <Users className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            {it.linkedUserNames.join(', ')}
          </span>
        ) : (
          <span className={isDark ? 'text-slate-500' : 'text-slate-400'}>General</span>
        ),
    },
    { label: 'Resumen técnico', render: (it) => <span className="leading-relaxed">{it.description || '—'}</span> },
  ];

  return (
    <div className="fixed inset-0 z-[72] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
      <div className={`flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${modalBg}`}>
        <div className={`flex items-center justify-between gap-3 border-b px-5 py-4 ${rowBorder}`}>
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-500">
              <GitCompareArrows className="h-3.5 w-3.5" />
              Comparativa Técnica ({items.length})
            </p>
            <h2 className="font-display text-lg font-bold">Comparador lado a lado</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`rounded-xl p-2 cursor-pointer ${isDark ? 'hover:bg-white/[0.08]' : 'hover:bg-slate-100'}`}
            aria-label="Cerrar comparador"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full min-w-[600px] text-left text-xs border-collapse">
            <thead>
              <tr className={`border-b ${rowBorder}`}>
                <th className={`w-44 px-4 py-3 text-[11px] font-bold uppercase ${labelCell}`}>
                  Atributo
                </th>
                {items.map((it) => (
                  <th key={it.id} className={`px-4 py-3 align-top border-l ${rowBorder}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        {it.code && (
                          <span className="font-mono text-[10px] font-bold text-rose-500 block">
                            {it.code}
                          </span>
                        )}
                        <p className="font-display text-sm font-bold leading-snug">{it.name}</p>
                        {it.subtitle && (
                          <p className={`text-[11px] font-normal ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                            {it.subtitle}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(it.id)}
                        className={`rounded-lg p-1 cursor-pointer shrink-0 ${isDark ? 'hover:bg-white/[0.10]' : 'hover:bg-slate-100'}`}
                        title="Quitar de comparativa"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {onInspect && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onInspect(it.id);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 px-2 py-1 text-[10px] font-bold text-rose-500 hover:bg-rose-600 hover:text-white cursor-pointer"
                        >
                          Ficha <ArrowUpRight className="w-3 h-3" />
                        </button>
                      )}
                      {onOpenPacer && (
                        <button
                          type="button"
                          onClick={() => onOpenPacer(it)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold cursor-pointer ${
                            isDark ? 'border-white/[0.12] hover:border-sky-500' : 'border-slate-300 bg-white hover:border-sky-500'
                          }`}
                        >
                          <Timer className="w-3 h-3 text-sky-500" />
                          Pacer
                        </button>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label} className={`border-b ${rowBorder}`}>
                  <td className={`px-4 py-2.5 text-[11px] font-semibold ${labelCell}`}>
                    {r.label}
                  </td>
                  {items.map((it) => (
                    <td key={`${r.label}_${it.id}`} className={`px-4 py-2.5 border-l align-top ${rowBorder}`}>
                      {r.render(it)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
