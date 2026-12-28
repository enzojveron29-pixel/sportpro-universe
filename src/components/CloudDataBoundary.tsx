import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { useSportPro } from '../context/SportProContext';
import {
  getCloudState, resolveCloudEntry, startCloud, stopCloud, subscribeCloud,
} from '../lib/cloudLocalStorage';

export function CloudDataBoundary({ children }: { children: React.ReactNode }) {
  const { user, activeInstitution } = useSportPro();
  const [firebaseUid, setFirebaseUid] = useState<string | null | undefined>(undefined);
  const [importing, setImporting] = useState(false);
  const cloud = useSyncExternalStore(subscribeCloud, getCloudState, getCloudState);
  const id = user ? activeInstitution.id : '';

  useEffect(() => onAuthStateChanged(auth, (u) => setFirebaseUid(u?.uid ?? null)), []);
  useEffect(() => {
    if (!id || !firebaseUid) { stopCloud(); return; }
    void startCloud(id);
    return stopCloud;
  }, [id, firebaseUid]);

  if (id && (firebaseUid === undefined || (firebaseUid && (!cloud || cloud.institutionId !== id || cloud.loading)))) {
    return <div className="min-h-screen grid place-items-center bg-slate-950 text-slate-200">Cargando datos de la nube…</div>;
  }
  const pending = cloud && cloud.institutionId === id ? Object.entries(cloud.entries).filter(([, e]) => e.pending) : [];
  const saving = cloud && Object.values(cloud.entries).some((e) => e.saving);
  async function uploadMissing() {
    setImporting(true);
    try {
      for (const [key, entry] of pending) if (!entry.revision) await resolveCloudEntry(key, 'local');
    } finally { setImporting(false); }
  }
  async function resolve(key: string, choice: 'local' | 'cloud') {
    await resolveCloudEntry(key, choice);
    if (choice === 'cloud' && getCloudState()?.entries[key]?.pending === false) window.location.reload();
  }
  return <>
    {children}
    {id && <details className="fixed bottom-3 left-3 z-[9999] max-w-sm rounded-lg border border-slate-600 bg-slate-900 p-2 text-xs text-slate-100 shadow-lg">
      <summary className="cursor-pointer font-semibold">Nube · {!firebaseUid ? 'sin sesión Firebase' : cloud?.error ? 'sin conexión' : saving ? 'guardando' : pending.length ? `${pending.length} pendientes` : 'conectada'}</summary>
      <div className="mt-2 max-h-64 space-y-2 overflow-auto">
        {!firebaseUid && <p>Ingresá con una cuenta de Firebase para sincronizar los datos de esta institución.</p>}
        {cloud?.error && <p>{cloud.error}</p>}
        {firebaseUid && <button className="underline" onClick={() => void startCloud(id)}>Recargar estado</button>}
        {pending.length > 0 && <p>Elegí qué copia conservar para cada área. Subir una copia local reemplaza la versión de nube de esa área.</p>}
        {pending.some(([, e]) => !e.revision) && <button disabled={importing} className="underline" onClick={() => void uploadMissing()}>{importing ? 'Subiendo…' : 'Subir áreas sin copia en la nube'}</button>}
        {pending.map(([key, entry]) => <div key={key} className="rounded border border-slate-600 p-2">
          <div className="break-all">{key}</div>
          {entry.error && <p className="text-amber-300">{entry.error}</p>}
          <div className="mt-1 flex gap-3">
            <button className="underline" onClick={() => void resolve(key, 'local')}>{entry.revision ? 'Reemplazar nube' : 'Subir local'}</button>
            {entry.revision && <button className="underline" onClick={() => void resolve(key, 'cloud')}>Usar nube</button>}
          </div>
        </div>)}
      </div>
    </details>}
  </>;
}
