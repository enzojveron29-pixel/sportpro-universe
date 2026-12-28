import React, { useState, useRef, useEffect } from 'react';
import { Minus, Maximize2, Minimize2, X, Move } from 'lucide-react';

export type ModalSizeMode = 'compact' | 'medium' | 'large' | 'maximized';

interface ResizableModalProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  isDark: boolean;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  initialSize?: ModalSizeMode;
}

export const ResizableModal: React.FC<ResizableModalProps> = ({
  isOpen,
  title,
  subtitle,
  icon,
  isDark,
  onClose,
  children,
  footer,
  initialSize = 'medium',
}) => {
  if (!isOpen) return null;

  const [sizeMode, setSizeMode] = useState<ModalSizeMode>(initialSize);
  const [isMinimized, setIsMinimized] = useState(false);
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>({
    width: initialSize === 'compact' ? 600 : initialSize === 'large' ? 1100 : 850,
    height: initialSize === 'compact' ? 450 : initialSize === 'large' ? 800 : 650,
  });

  const modalRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [position, setPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const [isResizing, setIsResizing] = useState(false);
  const resizeDirRef = useRef<string>('');
  const startMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const startDimRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });

  // Dragging handlers
  const handleMouseDownHeader = (e: React.MouseEvent) => {
    if (sizeMode === 'maximized') return;
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    });
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        setPosition({
          x: e.clientX - dragOffset.x,
          y: e.clientY - dragOffset.y,
        });
      } else if (isResizing) {
        const dx = e.clientX - startMouseRef.current.x;
        const dy = e.clientY - startMouseRef.current.y;
        setDimensions({
          width: Math.max(450, Math.min(window.innerWidth - 40, startDimRef.current.width + dx)),
          height: Math.max(300, Math.min(window.innerHeight - 40, startDimRef.current.height + dy)),
        });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
    };

    if (isDragging || isResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, isResizing, dragOffset]);

  const startResize = (e: React.MouseEvent, dir: string) => {
    e.stopPropagation();
    if (sizeMode === 'maximized') return;
    setIsResizing(true);
    resizeDirRef.current = dir;
    startMouseRef.current = { x: e.clientX, y: e.clientY };
    startDimRef.current = { width: dimensions.width, height: dimensions.height };
  };

  const modalBg = isDark
    ? 'bg-[#121722] border-white/[0.12] text-white shadow-2xl'
    : 'bg-white border-slate-200 text-slate-900 shadow-2xl';

  const sizeClasses =
    sizeMode === 'maximized'
      ? 'fixed inset-4 w-auto h-auto max-w-none max-h-none rounded-2xl'
      : sizeMode === 'compact'
      ? 'w-[600px] h-[480px]'
      : sizeMode === 'large'
      ? 'w-[1100px] h-[820px]'
      : 'w-[880px] h-[680px]';

  if (isMinimized) {
    return (
      <div className="fixed bottom-4 right-4 z-[9999] flex items-center gap-3 rounded-xl border border-rose-500/40 bg-slate-900 px-4 py-2.5 text-white shadow-2xl">
        <span className="text-xs font-bold truncate max-w-[200px]">{title}</span>
        <button
          type="button"
          onClick={() => setIsMinimized(false)}
          className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-500 cursor-pointer"
        >
          Restaurar
        </button>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 overflow-hidden">
      <div
        ref={modalRef}
        style={
          sizeMode === 'maximized'
            ? {}
            : {
                width: `${dimensions.width}px`,
                height: `${dimensions.height}px`,
                transform: `translate(${position.x}px, ${position.y}px)`,
              }
        }
        className={`relative flex flex-col overflow-hidden rounded-2xl border transition-all duration-150 ${modalBg} ${sizeClasses}`}
      >
        {/* Header - Draggable */}
        <div
          onMouseDown={handleMouseDownHeader}
          className={`flex items-center justify-between border-b px-5 py-3.5 cursor-move select-none shrink-0 ${
            isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {icon && <div className="text-rose-500 shrink-0">{icon}</div>}
            <div className="min-w-0">
              <h3 className="font-display text-sm font-bold truncate">{title}</h3>
              {subtitle && <p className={`text-[11px] truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0" onMouseDown={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setSizeMode('compact')}
              className={`px-2 py-1 rounded text-[10px] font-semibold transition ${
                sizeMode === 'compact' ? 'bg-rose-600 text-white' : isDark ? 'bg-white/10 text-slate-300 hover:bg-white/15' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
              }`}
              title="Tamaño Compacto"
            >
              Comp
            </button>
            <button
              type="button"
              onClick={() => setSizeMode('medium')}
              className={`px-2 py-1 rounded text-[10px] font-semibold transition ${
                sizeMode === 'medium' ? 'bg-rose-600 text-white' : isDark ? 'bg-white/10 text-slate-300 hover:bg-white/15' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
              }`}
              title="Tamaño Mediano"
            >
              Med
            </button>
            <button
              type="button"
              onClick={() => setSizeMode('large')}
              className={`px-2 py-1 rounded text-[10px] font-semibold transition ${
                sizeMode === 'large' ? 'bg-rose-600 text-white' : isDark ? 'bg-white/10 text-slate-300 hover:bg-white/15' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
              }`}
              title="Tamaño Grande"
            >
              Grande
            </button>
            <div className={`h-4 w-[1px] mx-1 ${isDark ? 'bg-white/15' : 'bg-slate-300'}`} />

            <button
              type="button"
              onClick={() => setIsMinimized(true)}
              className={`p-1.5 rounded-lg transition ${isDark ? 'hover:bg-white/10 text-slate-300' : 'hover:bg-slate-200 text-slate-700'}`}
              title="Minimizar"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setSizeMode((m) => (m === 'maximized' ? 'medium' : 'maximized'))}
              className={`p-1.5 rounded-lg transition ${isDark ? 'hover:bg-white/10 text-slate-300' : 'hover:bg-slate-200 text-slate-700'}`}
              title={sizeMode === 'maximized' ? 'Restaurar' : 'Maximizar'}
            >
              {sizeMode === 'maximized' ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-600 hover:text-white transition cursor-pointer"
              title="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div
            className={`flex items-center justify-end gap-2.5 px-5 py-3.5 border-t shrink-0 ${
              isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-50'
            }`}
          >
            {footer}
          </div>
        )}

        {/* Resize Handle - Bottom Right Corner */}
        {sizeMode !== 'maximized' && (
          <div
            onMouseDown={(e) => startResize(e, 'se')}
            className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize z-50 flex items-end justify-end p-0.5 opacity-50 hover:opacity-100"
            title="Redimensionar desde la esquina"
          >
            <div className="w-2 h-2 border-b-2 border-r-2 border-slate-400" />
          </div>
        )}
      </div>
    </div>
  );
};
