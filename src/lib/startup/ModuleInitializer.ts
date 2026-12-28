import { setCloudLocalItem } from '../cloudLocalWrite';
import { SYSTEM_AREAS, SYSTEM_MODULES } from '../../data/catalog';

export interface StorageVerificationResult {
  localStorageOk: boolean;
  sessionStorageOk: boolean;
}

export interface ModuleValidationResult {
  modulesCount: number;
  areasCount: number;
  valid: boolean;
}

export function verifyStorageAvailability(): StorageVerificationResult {
  if (typeof window === 'undefined') {
    return { localStorageOk: true, sessionStorageOk: true };
  }
  let localStorageOk = false;
  let sessionStorageOk = false;

  try {
    const probeKey = '__sp_boot_probe__';
    setCloudLocalItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    localStorageOk = true;
  } catch {
    localStorageOk = false;
  }

  try {
    const probeKey = '__sp_boot_probe__';
    window.sessionStorage.setItem(probeKey, '1');
    window.sessionStorage.removeItem(probeKey);
    sessionStorageOk = true;
  } catch {
    sessionStorageOk = false;
  }

  return { localStorageOk, sessionStorageOk };
}

export function initializeNotificationSubsystem(): {
  supported: boolean;
  permission: NotificationPermission | 'unsupported';
} {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return { supported: false, permission: 'unsupported' };
  }
  return {
    supported: true,
    permission: Notification.permission,
  };
}

export function validatePlatformModules(customModulesCount = 0): ModuleValidationResult {
  const uniqueIds = new Set<string>();
  for (const mod of SYSTEM_MODULES) {
    if (mod.id && mod.areaId) {
      uniqueIds.add(mod.id);
    }
  }
  return {
    modulesCount: uniqueIds.size + Math.max(0, customModulesCount),
    areasCount: SYSTEM_AREAS.length,
    valid: uniqueIds.size > 0 && SYSTEM_AREAS.length > 0,
  };
}

export function preloadStartupAssets(urls: string[], timeoutMs = 2400): Promise<{
  loadedCount: number;
  failedCount: number;
}> {
  if (typeof window === 'undefined' || urls.length === 0) {
    return Promise.resolve({ loadedCount: 0, failedCount: 0 });
  }

  return new Promise((resolve) => {
    let settled = 0;
    let loadedCount = 0;
    let failedCount = 0;
    let finished = false;

    const finalize = () => {
      if (finished) return;
      finished = true;
      resolve({ loadedCount, failedCount });
    };

    const timer = window.setTimeout(finalize, timeoutMs);

    urls.forEach((src) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        loadedCount += 1;
        settled += 1;
        if (settled >= urls.length) {
          window.clearTimeout(timer);
          finalize();
        }
      };
      img.onerror = () => {
        failedCount += 1;
        settled += 1;
        if (settled >= urls.length) {
          window.clearTimeout(timer);
          finalize();
        }
      };
      img.src = src;
    });
  });
}

export function scheduleBackgroundWarmup(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (typeof win.requestIdleCallback === 'function') {
    const id = win.requestIdleCallback(callback, { timeout: 2500 });
    return () => {
      win.cancelIdleCallback?.(id);
    };
  }
  const timer = window.setTimeout(callback, 450);
  return () => window.clearTimeout(timer);
}
