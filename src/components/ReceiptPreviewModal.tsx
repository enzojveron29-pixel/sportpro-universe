import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, FileText, Image as ImageIcon, Loader2, X } from 'lucide-react';
import { fetchAuthorizedReceiptBlobUrl } from '../lib/registrationClient';
import { ResizableModal } from './shared/ResizableModal';

export interface ReceiptPreviewTarget {
  fullName: string;
  receiptUrl: string;
  receiptName: string;
  receiptKind: 'image' | 'pdf' | 'word' | 'document';
  membershipPlanName?: string;
  membershipDurationLabel?: string;
}

interface ReceiptPreviewModalProps {
  target: ReceiptPreviewTarget | null;
  onClose: () => void;
  isDark?: boolean;
}

export const ReceiptPreviewModal: React.FC<ReceiptPreviewModalProps> = ({
  target,
  onClose,
  isDark = true,
}) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!target) {
      setBlobUrl(null);
      setError(null);
      return;
    }
    let active = true;
    let createdUrl: string | null = null;
    setLoading(true);
    setError(null);
    setBlobUrl(null);

    fetchAuthorizedReceiptBlobUrl(target.receiptUrl)
      .then((url) => {
        if (!active) {
          URL.revokeObjectURL(url);
          return;
        }
        createdUrl = url;
        setBlobUrl(url);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'No se pudo cargar el comprobante.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [target]);

  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, onClose]);

  if (!target) return null;

  const content = (
    <ResizableModal
      isOpen={Boolean(target)}
      title={`Comprobante · ${target.fullName}`}
      subtitle={`${target.receiptName}${target.membershipPlanName ? ` · ${target.membershipPlanName}` : ''}${target.membershipDurationLabel ? ` (${target.membershipDurationLabel})` : ''}`}
      icon={target.receiptKind === 'image' ? <ImageIcon className="w-4 h-4 text-sky-400" /> : <FileText className="w-4 h-4 text-emerald-400" />}
      isDark={isDark}
      onClose={onClose}
      initialSize="large"
      footer={
        blobUrl ? (
          <a
            href={blobUrl}
            download={target.receiptName}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <Download className="w-4 h-4" />
            <span>Descargar Comprobante</span>
          </a>
        ) : null
      }
    >
      <div className="min-h-[280px] flex items-center justify-center">
        {loading ? (
          <div className="flex flex-col items-center gap-2 text-xs text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
            <span>Cargando comprobante seguro...</span>
          </div>
        ) : error ? (
          <div className="text-center space-y-2 text-xs text-rose-400">
            <p>{error}</p>
          </div>
        ) : blobUrl && target.receiptKind === 'image' ? (
          <img
            src={blobUrl}
            alt={target.receiptName}
            className="max-h-[65vh] max-w-full rounded-xl object-contain border border-white/[0.08]"
          />
        ) : blobUrl && target.receiptKind === 'pdf' ? (
          <iframe
            src={blobUrl}
            title={target.receiptName}
            className="w-full h-[64vh] rounded-xl border border-white/[0.1] bg-white"
          />
        ) : blobUrl ? (
          <div className="text-center space-y-3 py-8 max-w-md">
            <FileText className="w-12 h-12 mx-auto text-sky-400" />
            <div className="space-y-1">
              <p className="text-sm font-bold">{target.receiptName}</p>
              <p className="text-xs text-slate-400">
                Documento Word / archivo adjunto listo para revisión. Descargalo para abrirlo con tu visor local.
              </p>
            </div>
            <a
              href={blobUrl}
              download={target.receiptName}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs"
            >
              <Download className="w-4 h-4" />
              <span>Descargar Comprobante</span>
            </a>
          </div>
        ) : null}
      </div>
    </ResizableModal>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
