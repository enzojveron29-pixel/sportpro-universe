import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import type { GymLevel } from '../../../lib/gymHubStore';

export const STAFF_GYM_ROLES = [
  'Superadmin',
  'Presidente',
  'Administrador',
  'Dueño de Gimnasio',
  'Profesor',
  'Entrenador',
  'Director Técnico (DT)',
  'Preparador Físico',
  'Nutricionista',
  'Fisioterapeuta',
];

export function canManageGymRole(role: string): boolean {
  return STAFF_GYM_ROLES.includes(role);
}

export function formatDateEs(dateStr: string): string {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-');
  if (!y || !m || !d) return dateStr;
  return `${d}/${m}/${y}`;
}

export const GymLevelBadge: React.FC<{ level: GymLevel }> = ({ level }) => {
  const cls =
    level === 'Avanzado'
      ? 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/25'
      : level === 'Intermedio'
      ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/25'
      : 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25';
  return (
    <span className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold whitespace-nowrap ${cls}`}>
      {level}
    </span>
  );
};

export const GymStatusBadge: React.FC<{ label: string; tone: 'green' | 'amber' | 'rose' | 'blue' | 'slate' }> = ({
  label,
  tone,
}) => {
  const map = {
    green: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
    amber: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/25',
    rose: 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/25',
    blue: 'text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/25',
    slate: 'text-slate-600 dark:text-slate-300 bg-slate-500/10 border-slate-500/25',
  };
  return (
    <span className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold whitespace-nowrap ${map[tone]}`}>
      {label}
    </span>
  );
};

export const GymModalShell: React.FC<{
  title: string;
  subtitle?: string;
  onClose: () => void;
  wide?: boolean;
  icon?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, subtitle, onClose, wide = false, icon, footer, children }) => {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const modal = (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/60 backdrop-blur-[3px] p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`w-full ${wide ? 'max-w-4xl' : 'max-w-2xl'} max-h-[calc(100dvh-1.5rem)] sm:max-h-[90vh] rounded-2xl border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] shadow-[0_24px_70px_-16px_rgba(15,23,42,0.45)] flex flex-col overflow-hidden my-auto`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-5 sm:px-6 py-4 border-b border-[var(--sp-border)] bg-[var(--sp-surface-2)] flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            {icon && (
              <div className="w-9 h-9 rounded-xl bg-[var(--sp-accent-soft)] text-[var(--sp-accent)] flex items-center justify-center shrink-0 mt-0.5">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-lg font-bold tracking-tight text-[var(--sp-text)] leading-snug truncate">
                {title}
              </h3>
              {subtitle && (
                <p className="text-xs text-[var(--sp-text-muted)] mt-0.5 leading-relaxed">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] hover:bg-[var(--sp-surface-3)] transition-colors cursor-pointer shrink-0"
            aria-label="Cerrar ventana"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-5 sp-scroll-contain">
          {children}
        </div>

        {footer && (
          <div className="shrink-0 px-5 sm:px-6 py-3.5 border-t border-[var(--sp-border)] bg-[var(--sp-surface-3)]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  if (typeof document === 'undefined') return modal;
  return createPortal(modal, document.body);
};

export const GymConfirmDeleteModal: React.FC<{
  title: string;
  description: string;
  onCancel: () => void;
  onConfirm: () => void;
}> = ({ title, description, onCancel, onConfirm }) => (
  <GymModalShell
    title={title}
    onClose={onCancel}
    footer={
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-xl border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] text-xs font-semibold hover:bg-[var(--sp-surface-3)] transition-colors cursor-pointer whitespace-nowrap"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          Eliminar definitivamente
        </button>
      </div>
    }
  >
    <div className="flex items-start gap-3 p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-sm">
      <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
      <p className="leading-relaxed text-xs sm:text-sm text-[var(--sp-text)]">{description}</p>
    </div>
  </GymModalShell>
);

export const GymToastNotice: React.FC<{
  message: string;
  tone: 'ok' | 'error';
  onDismiss: () => void;
}> = ({ message, tone, onDismiss }) => {
  const notice = (
    <div
      className={`fixed bottom-5 right-5 z-[220] max-w-sm rounded-xl border px-4 py-3 shadow-xl flex items-center gap-2.5 text-xs font-semibold ${
        tone === 'ok'
          ? 'bg-emerald-600 border-emerald-400 text-white'
          : 'bg-rose-600 border-rose-400 text-white'
      }`}
    >
      {tone === 'ok' ? (
        <CheckCircle2 className="w-4 h-4 shrink-0" />
      ) : (
        <AlertTriangle className="w-4 h-4 shrink-0" />
      )}
      <span className="flex-1">{message}</span>
      <button type="button" onClick={onDismiss} className="opacity-80 hover:opacity-100 cursor-pointer">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
  if (typeof document === 'undefined') return notice;
  return createPortal(notice, document.body);
};

export const GymEmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ icon, title, description, actionLabel, onAction }) => (
  <div className="sp-card p-8 text-center space-y-3">
    <div className="mx-auto w-12 h-12 rounded-2xl bg-[var(--sp-accent-soft)] text-[var(--sp-accent)] flex items-center justify-center">
      {icon}
    </div>
    <h4 className="font-display text-sm font-bold">{title}</h4>
    <p className="text-xs text-[var(--sp-text-muted)] max-w-md mx-auto">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-1 px-4 py-2 rounded-xl bg-[var(--sp-accent)] text-white text-xs font-semibold cursor-pointer hover:brightness-110 transition"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const gymInputCls =
  'w-full min-w-0 px-3 py-2 rounded-xl border border-[var(--sp-border-strong)] bg-[var(--sp-surface)] text-[var(--sp-text)] placeholder:text-[var(--sp-text-soft)] text-xs transition-colors outline-none focus:border-[var(--sp-accent)] focus:bg-[var(--sp-surface-2)]';
export const gymLabelCls = 'block text-xs font-semibold text-[var(--sp-text)]/80 mb-1.5';
