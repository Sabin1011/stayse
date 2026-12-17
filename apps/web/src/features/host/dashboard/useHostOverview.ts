import { useEffect, useState } from "react";
import { getHostBookingHistory, type HostBookingRecord } from "../../../services/api/hostBookingApi";
import { getMyProperties } from "../../../services/api/propertyApi";
import type { GetMyPropertiesPageResponse } from "../types/property.types";

export function useHostOverview(includeProperties: boolean) {
  const [history, setHistory] = useState<HostBookingRecord[] | null>();
  const [counts, setCounts] = useState<GetMyPropertiesPageResponse["counts"] | null>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    getHostBookingHistory(signal)
      .then((rows) => {
        if (!signal.aborted) setHistory(rows);
      })
      .catch(() => {
        if (!signal.aborted) setHistory(null);
      });
    if (includeProperties) {
      getMyProperties({ page: 1, limit: 1 }, signal)
        .then((data) => {
          if (!signal.aborted) setCounts(data.counts);
        })
        .catch(() => {
          if (!signal.aborted) setCounts(null);
        });
    }
    return () => controller.abort();
  }, [attempt, includeProperties]);

  function refresh() {
    setHistory(undefined);
    setCounts(undefined);
    setAttempt((n) => n + 1);
  }

  return { history, counts, refresh };
}
