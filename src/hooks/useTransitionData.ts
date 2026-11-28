import { useEffect, useState } from "react";
import { useAppStore } from "../store/useAppStore";
import { TRANSITION_METADATA } from "../data/careers/metadata";
import {
  getCachedTransitionBundle,
  loadTransitionBundle,
  type LoadedTransitionBundle,
} from "../data/careers/planLoader";

export type TransitionData = LoadedTransitionBundle;

export const useTransitionData = (loadBundle: boolean = false) => {
  const careerId = useAppStore((state) => state.careerId);
  const meta = TRANSITION_METADATA[careerId];
  const hasTransition = Boolean(meta);

  const cached = getCachedTransitionBundle(careerId);
  const [loadedEntry, setLoadedEntry] = useState<{
    careerId: string;
    bundle: LoadedTransitionBundle | undefined;
  } | null>(null);

  const resolvedData =
    cached ||
    (loadedEntry?.careerId === careerId ? loadedEntry.bundle : undefined);

  const loading = Boolean(
    loadBundle &&
      hasTransition &&
      !cached &&
      loadedEntry?.careerId !== careerId
  );

  useEffect(() => {
    if (!loadBundle || !hasTransition || getCachedTransitionBundle(careerId)) {
      return;
    }

    let cancelled = false;

    loadTransitionBundle(careerId)
      .then((loaded) => {
        if (cancelled) return;
        setLoadedEntry({ careerId, bundle: loaded || undefined });
      })
      .catch(() => {
        if (!cancelled) {
          setLoadedEntry({ careerId, bundle: undefined });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [careerId, loadBundle, hasTransition]);

  return {
    hasTransition,
    meta,
    data: resolvedData,
    loading,
  };
};
