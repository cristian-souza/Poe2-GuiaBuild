"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  ensureOfficialIconMapLoaded,
  isOfficialIconMapLoaded,
  subscribeOfficialIconMap,
} from "@/lib/poe2-assets";

/**
 * Garante o carregamento lazy e cacheado do mapa de 2.000+ ícones oficiais (/data/poe2-icon-map.json)
 * fora do bundle JavaScript do cliente, disparando 1 único re-render quando pronto.
 */
export function useOfficialIconMapReady(): boolean {
  const loaded = useSyncExternalStore(
    subscribeOfficialIconMap,
    isOfficialIconMapLoaded,
    () => false
  );

  useEffect(() => {
    if (!loaded) {
      ensureOfficialIconMapLoaded();
    }
  }, [loaded]);

  return loaded;
}
