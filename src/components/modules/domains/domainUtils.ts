import { useEffect, useRef, useState } from 'react';

export function useScopedState<T>(storageKey: string, fallback: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const fallbackRef = useRef(fallback);
  fallbackRef.current = fallback;
  const skipNextPersistRef = useRef(false);

  const [state, setState] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  });

  useEffect(() => {
    const onFactoryReset = () => {
      skipNextPersistRef.current = true;
      setState(fallbackRef.current);
    };
    window.addEventListener('sportpro-factory-reset', onFactoryReset);
    return () => window.removeEventListener('sportpro-factory-reset', onFactoryReset);
  }, []);

  useEffect(() => {
    if (skipNextPersistRef.current) {
      skipNextPersistRef.current = false;
      try {
        localStorage.removeItem(storageKey);
      } catch {
        // ignore storage errors
      }
      return;
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [storageKey, state]);

  return [state, setState];
}

export function exportDomainCsv(filename: string, rows: Array<Array<string | number>>) {
  const csv = rows
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function buildDomainWaLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function formatARS(val: number): string {
  return `ARS$ ${Math.round(val).toLocaleString('es-AR')}`;
}
