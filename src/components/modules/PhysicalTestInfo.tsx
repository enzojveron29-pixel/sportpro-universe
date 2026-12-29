import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Info, X } from 'lucide-react';
import type { TestGuide } from '../../lib/physicalProGuides';
import { TestDiagram } from './PhysicalTestDiagram';

function TestInfoDialog({ guide, close }: { guide: TestGuide; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => { element?.close(); };
  }, []);
  return createPortal(
    <dialog ref={dialog} aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); close(); }}
      onClick={event => { if (event.target === event.currentTarget) close(); }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(92vw,38rem)] overflow-y-auto rounded-2xl border border-slate-400/40 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-black/55 dark:bg-slate-900 dark:text-slate-100">
      <div className="space-y-4 p-4 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div><p className="text-xs font-semibold text-teal-600 dark:text-teal-400">{guide.component} · Protocolo v{guide.version}</p>
            <h2 id={titleId} className="text-xl font-bold">{guide.name}</h2></div>
          <button type="button" autoFocus onClick={close} aria-label="Cerrar información" className="rounded-lg p-2 hover:bg-slate-400/15"><X size={20}/></button>
        </div>
        <div className="rounded-xl bg-teal-500/10 p-3 text-sm"><b>¿Para qué sirve?</b><p>{guide.objective}</p></div>
        <p className="text-sm"><b>Qué evalúa:</b> {guide.system}</p>
        <TestDiagram pose={guide.pose}/>
        <p className="text-sm"><b>Materiales:</b> {guide.materials.join(', ') || 'Sin especificar'}</p>
        <p className="text-sm"><b>Preparación:</b> {guide.preparation}</p>
        <div><h3 className="font-semibold">Cómo se realiza</h3>
          <ol className="list-decimal space-y-1 pl-5 text-sm">{guide.steps.map((step, index) => <li key={index}>{step}</li>)}</ol></div>
        <p className="text-sm"><b>Cómo se mide:</b> {guide.measure} ({guide.unit})</p>
        <p className="text-sm"><b>Errores a evitar:</b> {guide.errors}</p>
        <div className="rounded-lg bg-amber-500/15 p-3 text-sm"><b>Seguridad:</b> {guide.safety}</div>
        <p className="text-xs opacity-70">Fuente: {guide.source}. La guía es orientativa y requiere criterio profesional.</p>
        {guide.video && /^https:\/\//.test(guide.video) && <a href={guide.video} target="_blank" rel="noopener noreferrer" className="text-sm underline">Ver demostración</a>}
      </div>
    </dialog>, document.body
  );
}

export function PhysicalTestInfo({ guide }: { guide: TestGuide }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => { setOpen(false); queueMicrotask(() => trigger.current?.focus()); };
  return <>
    <button ref={trigger} type="button" onClick={() => setOpen(true)} aria-label={'Información sobre ' + guide.name}
      title={'Información sobre ' + guide.name} aria-haspopup="dialog"
      className="inline-flex shrink-0 items-center justify-center rounded-lg p-2 text-sky-600 hover:bg-sky-500/15 focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-sky-400">
      <Info size={19}/>
    </button>
    {open && <TestInfoDialog guide={guide} close={close}/>}
  </>;
}
