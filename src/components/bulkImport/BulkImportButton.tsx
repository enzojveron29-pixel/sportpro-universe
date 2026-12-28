import React, { useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { canUserRunBulkImport } from '../../lib/bulkImport/securitySanitizer';
import type {
  BulkImportExecutionResult,
  BulkImportModuleId,
} from '../../lib/bulkImport/types';
import { BulkImportWizardModal } from './BulkImportWizardModal';

export interface BulkImportButtonProps {
  moduleId: BulkImportModuleId;
  operationalSubmoduleId?: string;
  alternateModuleIds?: BulkImportModuleId[];
  variant?: 'banner' | 'solid' | 'light' | 'compact';
  className?: string;
  onCompleted?: (result: BulkImportExecutionResult) => void;
}

export const BulkImportButton: React.FC<BulkImportButtonProps> = ({
  moduleId,
  operationalSubmoduleId,
  alternateModuleIds,
  variant = 'banner',
  className = '',
  onCompleted,
}) => {
  const { effectiveRole, canEditContent } = useSportPro();
  const [open, setOpen] = useState(false);

  if (!canUserRunBulkImport(effectiveRole, canEditContent, moduleId)) {
    return null;
  }

  const baseStyles =
    variant === 'banner'
      ? 'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-extrabold tracking-wide bg-white/12 hover:bg-white/22 text-white border border-white/25 shadow-sm transition-all cursor-pointer'
      : variant === 'light'
      ? 'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-extrabold tracking-wide bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 shadow-sm transition-all cursor-pointer'
      : variant === 'compact'
      ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-extrabold tracking-wide bg-rose-700 hover:bg-rose-600 text-white shadow-sm transition-all cursor-pointer'
      : 'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold tracking-wide bg-rose-700 hover:bg-rose-600 text-white shadow-sm transition-all cursor-pointer';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`${baseStyles} ${className}`}
        title="Abrir asistente de importación masiva inteligente (Excel, CSV o Copiar y Pegar)"
      >
        <FileSpreadsheet className="w-4 h-4 shrink-0" />
        <span>IMPORTAR MASIVAMENTE</span>
      </button>

      {open && (
        <BulkImportWizardModal
          open={open}
          initialModuleId={moduleId}
          operationalSubmoduleId={operationalSubmoduleId}
          alternateModuleIds={alternateModuleIds}
          onClose={() => setOpen(false)}
          onCompleted={onCompleted}
        />
      )}
    </>
  );
};
