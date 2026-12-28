import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronDown,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Loader2,
  Printer,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import {
  UniversalExportDocument,
  UniversalExportFormat,
  executeUniversalExport,
} from '../../lib/universalExporters';

export interface UniversalExportButtonProps {
  label?: string;
  variant?: 'default' | 'banner' | 'compact';
  align?: 'left' | 'right';
  defaultOrientation?: 'portrait' | 'landscape';
  buildDocument: () => UniversalExportDocument;
  className?: string;
  disabled?: boolean;
}

interface ActionEntry {
  id: string;
  format: UniversalExportFormat;
  blankTemplate: boolean;
  label: string;
  icon: React.ReactNode;
  accentClass: string;
}

export const UniversalExportButton: React.FC<UniversalExportButtonProps> = ({
  label = 'Exportar / Imprimir',
  variant = 'default',
  align = 'right',
  defaultOrientation = 'landscape',
  buildDocument,
  className = '',
  disabled = false,
}) => {
  const { activeInstitution } = useSportPro();
  const [open, setOpen] = useState(false);
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>(defaultOrientation);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [doneId, setDoneId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const MENU_WIDTH = 316;

  const updateMenuPosition = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = align === 'right' ? rect.right - MENU_WIDTH : rect.left;
    left = Math.max(12, Math.min(left, vw - MENU_WIDTH - 12));
    const estimatedHeight = 365;
    let top = rect.bottom + 8;
    if (top + estimatedHeight > vh - 12 && rect.top - estimatedHeight - 8 > 12) {
      top = rect.top - estimatedHeight - 8;
    } else if (top + estimatedHeight > vh - 12) {
      top = Math.max(12, vh - estimatedHeight - 12);
    }
    setMenuPos({ top, left });
  }, [align]);

  useLayoutEffect(() => {
    if (!open) return;
    updateMenuPosition();
  }, [open, updateMenuPosition]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        buttonRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleReposition = () => updateMenuPosition();
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, updateMenuPosition]);

  const enrichDocument = (): UniversalExportDocument => {
    const base = buildDocument();
    return {
      ...base,
      institutionName: base.institutionName || activeInstitution.name,
      institutionInitials: base.institutionInitials || activeInstitution.crestInitials,
      institutionPrimaryColor: base.institutionPrimaryColor || activeInstitution.primaryColor,
      institutionLogoUrl: base.institutionLogoUrl || activeInstitution.logoUrl,
    };
  };

  const handleRun = async (format: UniversalExportFormat, blankTemplate: boolean, actionId: string) => {
    if (busyId) return;
    setErrorMsg(null);
    if (format === 'print') {
      // Execute print synchronously inside click event so browser keeps user gesture!
      try {
        const docData = enrichDocument();
        setOpen(false);
        void executeUniversalExport('print', docData, {
          blankTemplate,
          orientation,
          includeChecklist: true,
          includeSignatures: true,
        });
      } catch (err) {
        console.error('Universal print error:', err);
        setErrorMsg('No se pudo abrir la vista de impresión. Prueba con PDF.');
      }
      return;
    }

    setBusyId(actionId);
    try {
      const docData = enrichDocument();
      await executeUniversalExport(format, docData, {
        blankTemplate,
        orientation,
        includeChecklist: true,
        includeSignatures: true,
      });
      setDoneId(actionId);
      window.setTimeout(() => {
        setDoneId((prev) => (prev === actionId ? null : prev));
      }, 1800);
    } catch (err) {
      console.error('Universal export error:', err);
      setErrorMsg('No se pudo generar el archivo. Intenta nuevamente.');
    } finally {
      setBusyId(null);
    }
  };

  const dataActions: ActionEntry[] = [
    {
      id: 'data_pdf',
      format: 'pdf',
      blankTemplate: false,
      label: 'PDF',
      icon: <FileText className="h-3.5 w-3.5 text-rose-500" />,
      accentClass: 'hover:bg-rose-500/10 hover:text-rose-500',
    },
    {
      id: 'data_docx',
      format: 'docx',
      blankTemplate: false,
      label: 'Word (.docx)',
      icon: <FileText className="h-3.5 w-3.5 text-sky-500" />,
      accentClass: 'hover:bg-sky-500/10 hover:text-sky-500',
    },
    {
      id: 'data_xlsx',
      format: 'xlsx',
      blankTemplate: false,
      label: 'Excel (.xlsx)',
      icon: <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500" />,
      accentClass: 'hover:bg-emerald-500/10 hover:text-emerald-500',
    },
    {
      id: 'data_csv',
      format: 'csv',
      blankTemplate: false,
      label: 'CSV',
      icon: <FileSpreadsheet className="h-3.5 w-3.5 text-teal-500" />,
      accentClass: 'hover:bg-teal-500/10 hover:text-teal-500',
    },
    {
      id: 'data_json',
      format: 'json',
      blankTemplate: false,
      label: 'JSON',
      icon: <FileCode2 className="h-3.5 w-3.5 text-amber-500" />,
      accentClass: 'hover:bg-amber-500/10 hover:text-amber-500',
    },
    {
      id: 'data_print',
      format: 'print',
      blankTemplate: false,
      label: 'Imprimir',
      icon: <Printer className="h-3.5 w-3.5 text-[var(--sp-text)]" />,
      accentClass: 'hover:bg-[var(--sp-surface-3)]',
    },
  ];

  const templateActions: ActionEntry[] = [
    {
      id: 'tpl_pdf',
      format: 'pdf',
      blankTemplate: true,
      label: 'Plantilla PDF',
      icon: <FileText className="h-3.5 w-3.5 text-rose-500" />,
      accentClass: 'hover:bg-rose-500/10 hover:text-rose-500',
    },
    {
      id: 'tpl_docx',
      format: 'docx',
      blankTemplate: true,
      label: 'Plantilla Word',
      icon: <FileText className="h-3.5 w-3.5 text-sky-500" />,
      accentClass: 'hover:bg-sky-500/10 hover:text-sky-500',
    },
    {
      id: 'tpl_xlsx',
      format: 'xlsx',
      blankTemplate: true,
      label: 'Plantilla Excel',
      icon: <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500" />,
      accentClass: 'hover:bg-emerald-500/10 hover:text-emerald-500',
    },
    {
      id: 'tpl_csv',
      format: 'csv',
      blankTemplate: true,
      label: 'Plantilla CSV',
      icon: <FileSpreadsheet className="h-3.5 w-3.5 text-teal-500" />,
      accentClass: 'hover:bg-teal-500/10 hover:text-teal-500',
    },
    {
      id: 'tpl_print',
      format: 'print',
      blankTemplate: true,
      label: 'Imprimir plantilla',
      icon: <Printer className="h-3.5 w-3.5 text-[var(--sp-text)]" />,
      accentClass: 'hover:bg-[var(--sp-surface-3)]',
    },
  ];

  const triggerClasses =
    variant === 'banner'
      ? 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-50'
      : variant === 'compact'
      ? 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] hover:bg-[var(--sp-surface-3)] text-[11px] font-semibold text-[var(--sp-text)] whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-50'
      : 'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] hover:bg-[var(--sp-surface-3)] text-xs font-semibold text-[var(--sp-text)] whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-50';

  const renderActionButton = (item: ActionEntry) => {
    const isBusy = busyId === item.id;
    const isDone = doneId === item.id;
    return (
      <button
        key={item.id}
        type="button"
        disabled={busyId !== null}
        onClick={() => void handleRun(item.format, item.blankTemplate, item.id)}
        className={`flex items-center gap-2 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-1)] px-2.5 py-2 text-left text-[11px] font-semibold text-[var(--sp-text)] transition-colors cursor-pointer disabled:opacity-50 ${item.accentClass}`}
      >
        {isBusy ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--sp-accent)] shrink-0" />
        ) : isDone ? (
          <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
        ) : (
          <span className="shrink-0">{item.icon}</span>
        )}
        <span className="truncate">{isDone ? 'Listo' : item.label}</span>
      </button>
    );
  };

  return (
    <div className={`relative inline-flex ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          setErrorMsg(null);
          setOpen((prev) => !prev);
        }}
        className={triggerClasses}
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>{label}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open &&
        menuPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ top: menuPos.top, left: menuPos.left, width: MENU_WIDTH }}
            className="no-print fixed z-[9999] rounded-2xl border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] p-3.5 text-[var(--sp-text)] shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--sp-border)] pb-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--sp-text-muted)]">
                Orientación
              </span>
              <div className="inline-flex rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-1)] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setOrientation('portrait')}
                  className={`rounded-md px-2 py-1 font-semibold transition-colors cursor-pointer ${
                    orientation === 'portrait'
                      ? 'bg-rose-600 text-white'
                      : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]'
                  }`}
                >
                  Vertical A4
                </button>
                <button
                  type="button"
                  onClick={() => setOrientation('landscape')}
                  className={`rounded-md px-2 py-1 font-semibold transition-colors cursor-pointer ${
                    orientation === 'landscape'
                      ? 'bg-rose-600 text-white'
                      : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]'
                  }`}
                >
                  Horizontal A4
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-rose-500">
                  Datos actuales
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {dataActions.map(renderActionButton)}
                </div>
              </div>

              <div className="border-t border-[var(--sp-border)] pt-2.5">
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-500">
                  Plantilla en blanco (para completar)
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {templateActions.map(renderActionButton)}
                </div>
              </div>

              {errorMsg && (
                <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-medium text-rose-500">
                  {errorMsg}
                </p>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
