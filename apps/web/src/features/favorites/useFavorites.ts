import { createContext, useContext, useEffect, useState } from "react";
import { getFavorites } from "../../services/api/favoritesApi";
import type { PropertyRecord } from "../host/types/property.types";

export function useFavoritesList(userId: string | undefined, pathname: string) {
  const [result, setResult] = useState<{
    userId: string;
    properties: PropertyRecord[];
    failed: boolean;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    const { signal } = controller;
    getFavorites(signal)
      .then((properties) => {
        if (!signal.aborted) setResult({ userId, properties, failed: false });
      })
      .catch(() => {
        if (!signal.aborted) setResult({ userId, properties: [], failed: true });
      });
    return () => controller.abort();
  }, [userId, pathname, attempt]);

  const current = result?.userId === userId ? result : null;
  return {
    properties: current?.properties ?? [],
    loading: !current,
    failed: current?.failed,
    retry() {
      setResult(null);
      setAttempt((value) => value + 1);
    },
    update(property: PropertyRecord, saved: boolean) {
      setResult((previous) => {
        if (!previous) return null;
        const others = previous.properties.filter(({ props }) => props.id !== property.props.id);
        return { ...previous, properties: saved ? [property, ...others] : others };
      });
      // Refresh if login or navigation started a list request before the change.
      setAttempt((value) => value + 1);
    },
  };
}

export const FavoritesContext = createContext<ReturnType<typeof useFavoritesList> | null>(null);

export function useFavorites() {
  const favorites = useContext(FavoritesContext);
  if (!favorites) throw new Error("Favorites require SiteLayout");
  return favorites;
}
