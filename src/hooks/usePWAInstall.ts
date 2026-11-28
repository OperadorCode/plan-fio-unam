/**
 * Hook compartido para gestionar el ciclo de vida de instalación de la PWA.
 * Usa un store externo único a nivel de módulo para evitar listeners duplicados
 * entre HeaderActions e InstallPrompt.
 */

import { useCallback, useSyncExternalStore } from "react";
import type { BeforeInstallPromptEvent } from "../types";

let sharedDeferredPrompt: BeforeInstallPromptEvent | null = null;
const subscribers = new Set<() => void>();
let initialized = false;

const notify = () => {
  subscribers.forEach((cb) => cb());
};

const ensureInitialized = () => {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  window.addEventListener("beforeinstallprompt", (e: Event) => {
    const promptEvent = e as BeforeInstallPromptEvent;
    promptEvent.preventDefault();
    sharedDeferredPrompt = promptEvent;
    notify();
  });

  window.addEventListener("appinstalled", () => {
    sharedDeferredPrompt = null;
    notify();
  });
};

const subscribe = (callback: () => void) => {
  ensureInitialized();
  subscribers.add(callback);
  return () => {
    subscribers.delete(callback);
  };
};

const getSnapshot = () => sharedDeferredPrompt !== null;
const getServerSnapshot = () => false;

export const usePWAInstall = () => {
  const isInstallable = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const install = useCallback(async () => {
    if (!sharedDeferredPrompt) return false;

    sharedDeferredPrompt.prompt();
    const choice = await sharedDeferredPrompt.userChoice;
    sharedDeferredPrompt = null;
    notify();
    return choice.outcome === "accepted";
  }, []);

  return { isInstallable, install };
};
