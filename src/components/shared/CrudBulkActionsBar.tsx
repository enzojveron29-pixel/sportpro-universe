/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  Pencil,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { HelpInfoButton } from '../help/HelpInfoButton';

export interface CrudBulkActionsBarProps {
  totalCount: number;
  selectedCount: number;
  allSelected: boolean;
  onToggleSelectAll: () => void;
  onClearSelection: () => void;
  onDeleteSelected: () => void;
  onDeleteAll: () => void;
  onEditSelected?: () => void;
  helpIdPrefix?: string;
  itemLabelPlural?: string;
  disabled?: boolean;
  extraActions?: React.ReactNode;
}

export const CrudConfirmModal: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  dangerPhrase?: string;
  onCancel: () => void;
  onConfirm: () => void;
}> = ({
  open,
  title,
  description,
  confirmLabel,
  dangerPhrase,
  onCancel,
  onConfirm,
}) => {
  const [typed, setTyped] = useState('');

  if (!open) return null;

  const canConfirm = !dangerPhrase || typed.trim().toUpperCase() === dangerPhrase.toUpperCase();

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="crud-confirm-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/[0.12] bg-white dark:bg-[#11151d] p-5 shadow-2xl space-y-4 text-slate-900 dark:text-slate-100">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3 id="crud-confirm-title" className="font-display text-base font-bold leading-tight">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setTyped('');
              onCancel();
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            aria-label="Cerrar confirmación"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {description}
        </p>

        {dangerPhrase && (
          <div className="space-y-1.5 text-xs">
            <label className="block text-slate-500 dark:text-slate-400">
              Escribí <strong className="font-mono text-rose-600 dark:text-rose-400">{dangerPhrase}</strong> para confirmar:
            </label>
            <input
              type="text"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={dangerPhrase}
              className="w-full rounded-xl border border-slate-300 dark:border-white/[0.12] bg-slate-50 dark:bg-[#0b0e14] px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/40"
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              setTyped('');
              onCancel();
            }}
            className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/[0.12] text-xs font-medium hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={() => {
              setTyped('');
              onConfirm();
            }}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const CrudBulkActionsBar: React.FC<CrudBulkActionsBarProps> = ({
  totalCount,
  selectedCount,
  allSelected,
  onToggleSelectAll,
  onClearSelection,
  onDeleteSelected,
  onDeleteAll,
  onEditSelected,
  helpIdPrefix = 'crud_bulk',
  itemLabelPlural = 'registros',
  disabled = false,
  extraActions,
}) => {
  const [confirmMode, setConfirmMode] = useState<'none' | 'bulk' | 'all'>('none');

  if (totalCount === 0 && !extraActions) return null;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/90 dark:bg-white/[0.03] px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {totalCount > 0 && (
            <button
              type="button"
              disabled={disabled}
              onClick={onToggleSelectAll}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#0b0e14] hover:border-rose-500/40 font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer disabled:opacity-45"
            >
              {allSelected ? (
                <CheckSquare className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              ) : (
                <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              )}
              <span>{allSelected ? 'Quitar selección' : 'Seleccionar todo'}</span>
            </button>
          )}
          <HelpInfoButton
            helpId={`${helpIdPrefix}:seleccionar_todo`}
            label="Selección masiva"
            size="xs"
          />

          {selectedCount > 0 && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400 tabular-nums whitespace-nowrap">
              {selectedCount} seleccionado{selectedCount === 1 ? '' : 's'}
              <button
                type="button"
                onClick={onClearSelection}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                title="Limpiar selección"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {extraActions}

          {selectedCount === 1 && onEditSelected && !disabled && (
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={onEditSelected}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-sky-500/35 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 font-semibold whitespace-nowrap cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5 shrink-0" />
                <span>Editar</span>
              </button>
              <HelpInfoButton
                helpId={`${helpIdPrefix}:editar`}
                label="Editar registro"
                size="xs"
              />
            </div>
          )}

          {selectedCount > 0 && !disabled && (
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setConfirmMode('bulk')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold whitespace-nowrap cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span>Eliminar ({selectedCount})</span>
              </button>
              <HelpInfoButton
                helpId={`${helpIdPrefix}:eliminar_masivo`}
                label="Eliminar masivamente"
                size="xs"
              />
            </div>
          )}

          {totalCount > 0 && !disabled && (
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setConfirmMode('all')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-rose-500/35 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 font-semibold whitespace-nowrap cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span>Eliminar todos ({totalCount})</span>
              </button>
              <HelpInfoButton
                helpId={`${helpIdPrefix}:eliminar_todos`}
                label="Eliminar todos los datos"
                size="xs"
                isMandatoryWarning
              />
            </div>
          )}
        </div>
      </div>

      <CrudConfirmModal
        open={confirmMode === 'bulk'}
        title={`Eliminar ${selectedCount} ${itemLabelPlural}`}
        description={`Se eliminarán definitivamente los ${selectedCount} ${itemLabelPlural} seleccionados. Esta acción no se puede deshacer.`}
        confirmLabel={`Eliminar ${selectedCount}`}
        onCancel={() => setConfirmMode('none')}
        onConfirm={() => {
          setConfirmMode('none');
          onDeleteSelected();
        }}
      />

      <CrudConfirmModal
        open={confirmMode === 'all'}
        title={`Eliminar todos los ${itemLabelPlural}`}
        description={`Se eliminarán los ${totalCount} ${itemLabelPlural} almacenados en esta sección dejando la lista completamente vacía.`}
        confirmLabel="Eliminar todo"
        dangerPhrase="ELIMINAR"
        onCancel={() => setConfirmMode('none')}
        onConfirm={() => {
          setConfirmMode('none');
          onDeleteAll();
        }}
      />
    </>
  );
};
