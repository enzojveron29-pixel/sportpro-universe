import { doc, getDocFromServer } from 'firebase/firestore';
import { db, testConnection } from '../firebase';

export interface BackendCheckResult {
  ok: boolean;
  latencyMs: number | null;
  error?: string;
}

export interface DatabaseCheckResult {
  ok: boolean;
  latencyMs: number | null;
  error?: string;
}

// The hosted server checks its PostgreSQL connection before answering health.
// Local installations without Supabase continue to check Firestore.
export async function checkDatabaseConnectivity(timeoutMs = 4500): Promise<DatabaseCheckResult> {
  if (typeof window === 'undefined') return { ok: true, latencyMs: 0 };
  const started = performance.now();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch('/api/health', { cache: 'no-store', signal: controller.signal });
    if (!response.ok) return { ok: false, latencyMs: Math.round(performance.now() - started), error: 'La base de datos del servidor no respondió.' };
    const data = await response.json() as { database?: string };
    if (data.database === 'supabase') return { ok: true, latencyMs: Math.round(performance.now() - started) };
    return await checkFirestoreConnectivity(timeoutMs);
  } catch {
    return { ok: false, latencyMs: Math.round(performance.now() - started), error: 'No se pudo consultar la base de datos del servidor.' };
  } finally {
    window.clearTimeout(timer);
  }
}

export function checkInternetConnectivity(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

export async function checkBackendHealth(timeoutMs = 4000): Promise<BackendCheckResult> {
  if (typeof window === 'undefined') {
    return { ok: true, latencyMs: 0 };
  }
  const started = performance.now();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch('/api/health', {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    const latencyMs = Math.round(performance.now() - started);
    if (!response.ok) {
      return {
        ok: false,
        latencyMs,
        error: `El servidor respondió con estado HTTP ${response.status}.`,
      };
    }
    const data = (await response.json()) as { status?: string };
    if (data?.status !== 'ok') {
      return {
        ok: false,
        latencyMs,
        error: 'El servicio principal reportó un estado incompleto.',
      };
    }
    return { ok: true, latencyMs };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - started);
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    return {
      ok: false,
      latencyMs,
      error: isAbort
        ? 'Tiempo de espera agotado al conectar con el servidor.'
        : 'No se pudo establecer comunicación con el servidor principal.',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function checkFirestoreConnectivity(timeoutMs = 4500): Promise<DatabaseCheckResult> {
  if (typeof window === 'undefined') {
    return { ok: true, latencyMs: 0 };
  }
  const started = performance.now();

  try {
    const probe = Promise.race([
      (async () => {
        const res = await testConnection();
        if (res.reachable) return { reachable: true };
        // Fallback probe against public config path if test/connection reported transient state
        try {
          await getDocFromServer(doc(db, 'platform_config', 'splash_screen'));
          return { reachable: true };
        } catch (innerErr) {
          const code = (innerErr as { code?: string })?.code ?? '';
          const msg = innerErr instanceof Error ? innerErr.message : String(innerErr);
          if (code === 'not-found' || code === 'permission-denied') {
            return { reachable: true };
          }
          return { reachable: false, errorMessage: msg };
        }
      })(),
      new Promise<{ reachable: false; errorMessage: string }>((resolve) =>
        window.setTimeout(
          () => resolve({ reachable: false, errorMessage: 'Tiempo de espera agotado al consultar la base de datos.' }),
          timeoutMs
        )
      ),
    ]);

    const outcome = await probe;
    const latencyMs = Math.round(performance.now() - started);
    if (!outcome.reachable) {
      return {
        ok: false,
        latencyMs,
        error: outcome.errorMessage || 'No fue posible verificar la base de datos en la nube.',
      };
    }
    return { ok: true, latencyMs };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Math.round(performance.now() - started),
      error: err instanceof Error ? err.message : 'Error de conexión con la base de datos.',
    };
  }
}
