import React, { useEffect, useState } from 'react';
import { Download, Smartphone, Wifi, WifiOff, X } from 'lucide-react';
import { useSportPro } from '../context/SportProContext';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(userAgent));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        title="Instalar App SPORTPRO UNIVERSE"
        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition cursor-pointer whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5" />
        {!compact && <span>Instalar App</span>}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          title="Instalar en iPhone / iPad"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer whitespace-nowrap"
        >
          <Smartphone className="w-3.5 h-3.5 text-emerald-500" />
          {!compact && <span>Instalar iOS</span>}
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#121722] border border-slate-200/80 dark:border-white/[0.08] p-5 shadow-2xl space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white">
                  Instalar en iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                1. Pulsa el botón <strong>Compartir</strong> en la barra de Safari.<br />
                2. Desliza y selecciona <strong>Agregar a inicio</strong> para usar SPORTPRO UNIVERSE en pantalla completa.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-lg bg-emerald-500 py-2 text-xs font-semibold text-slate-950 cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { offlineSimulated, offlineQueue, setBackupOfflineModalOpen } = useSportPro();

  if (isOnline && !offlineSimulated && offlineQueue.length === 0) return null;

  return (
    <button
      type="button"
      onClick={() => setBackupOfflineModalOpen(true)}
      className="fixed bottom-16 lg:bottom-4 left-4 z-40 flex items-center gap-2 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 shadow-lg cursor-pointer no-print"
    >
      <WifiOff className="w-3.5 h-3.5" />
      <span>
        {!isOnline || offlineSimulated
          ? `Modo Offline — Cola local (${offlineQueue.length})`
          : `Cola pendiente por sincronizar (${offlineQueue.length})`}
      </span>
    </button>
  );
};

export const RealtimeSyncBadge: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { wsConnected, offlineSimulated, offlineQueue, setBackupOfflineModalOpen } = useSportPro();

  const synced = isOnline && wsConnected && !offlineSimulated;

  return (
    <button
      type="button"
      onClick={() => setBackupOfflineModalOpen(true)}
      title="Estado de sincronización en nube y cola offline"
      className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-[#121722] text-[11px] font-mono text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#182032] cursor-pointer whitespace-nowrap"
    >
      {synced ? (
        <Wifi className="w-3 h-3 text-emerald-500" />
      ) : (
        <WifiOff className="w-3 h-3 text-amber-500" />
      )}
      <span>{synced ? 'Sync Cloud' : `Offline (${offlineQueue.length})`}</span>
    </button>
  );
};
