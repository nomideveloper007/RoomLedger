import { useState, useEffect } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

/** The service worker waiting to take over (a newer app shell was deployed). */
let waitingWorker: ServiceWorker | null = null;
const updateListeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

function notifyUpdateListeners() {
  updateListeners.forEach((fn) => fn());
}

/**
 * Registers the Service Worker & global beforeinstallprompt listener immediately on boot
 */
export function registerServiceWorker() {
  if (typeof window === 'undefined') return;

  // Capture beforeinstallprompt globally as early as possible (even on Login screen)
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    deferredInstallPrompt = e as BeforeInstallPromptEvent;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    notifyListeners();
    console.log('[PWA] App successfully installed on device!');
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .then((reg) => {
          console.log('[PWA] Service Worker registered successfully with scope:', reg.scope);

          const track = (worker: ServiceWorker | null | undefined) => {
            if (!worker) return;
            waitingWorker = worker;
            notifyUpdateListeners();
          };

          // A previous visit already downloaded a newer shell.
          if (reg.waiting) track(reg.waiting);

          reg.addEventListener('updatefound', () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                track(reg.installing);
              }
            });
          });
        })
        .catch((err) => {
          console.warn('[PWA] Service Worker registration failed:', err);
        });
    });
  }
}

/**
 * Hook that surfaces a pending service-worker update, so the UI can ask the user to reload
 * once (Phase 2 replaced the auth flow and bumped the cache name).
 */
export function useServiceWorkerUpdate() {
  const [updateReady, setUpdateReady] = useState<boolean>(() => Boolean(waitingWorker));

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sync = () => setUpdateReady(Boolean(waitingWorker));
    sync();
    updateListeners.add(sync);
    return () => {
      updateListeners.delete(sync);
    };
  }, []);

  const applyUpdate = () => {
    if (typeof window === 'undefined') return;
    const worker = waitingWorker;
    if (!worker) {
      window.location.reload();
      return;
    }
    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), {
      once: true,
    });
    worker.postMessage({ type: 'SKIP_WAITING' });
  };

  return { updateReady, applyUpdate };
}

/**
 * Hook to manage PWA Installation state and prompt
 */
export function usePWAInstall() {
  const [isInstallable, setIsInstallable] = useState<boolean>(() => Boolean(deferredInstallPrompt));
  const [isInstalled, setIsInstalled] = useState<boolean>(false);
  const [isIOS, setIsIOS] = useState<boolean>(false);
  const [showIOSInstructions, setShowIOSInstructions] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Detect if already installed (standalone mode)
    const checkInstalled = () =>
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true ||
      document.referrer.includes('android-app://');

    setIsInstalled(checkInstalled());

    // Detect iOS devices
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isAppleDevice = /iphone|ipad|ipod/.test(userAgent) && !(window as any).MSStream;
    setIsIOS(isAppleDevice);

    const syncState = () => {
      setIsInstallable(Boolean(deferredInstallPrompt));
      setIsInstalled(checkInstalled());
    };

    syncState();
    listeners.add(syncState);

    return () => {
      listeners.delete(syncState);
    };
  }, []);

  const triggerInstall = async (): Promise<boolean> => {
    if (deferredInstallPrompt) {
      try {
        await deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          setIsInstalled(true);
          setIsInstallable(false);
          deferredInstallPrompt = null;
          notifyListeners();
          return true;
        }
        return false;
      } catch (err) {
        console.error('[PWA] Install prompt error:', err);
      }
    }

    // If native prompt is not ready (e.g. iOS Safari or browser requires manual menu install), show visual guide modal
    setShowIOSInstructions(true);
    return false;
  };

  return {
    isInstallable,
    isInstalled,
    isIOS,
    showIOSInstructions,
    setShowIOSInstructions,
    triggerInstall,
  };
}
