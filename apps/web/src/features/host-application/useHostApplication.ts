import { useEffect, useState } from "react";
import { getMyHostApplication } from "../../services/api/hostApplicationApi";
import type { MyHostApplication } from "./types/hostApplication.types";

export function useHostApplication() {
  const [application, setApplication] =
    useState<MyHostApplication | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading) return;
    let active = true;

    getMyHostApplication()
      .then((response) => {
        if (active) setApplication(response.data);
      })
      .catch(() => {
        if (active) setError("Unable to load your application. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loading]);

  function refreshApplication() {
    setLoading(true);
    setError("");
  }

  return { application, loading, error, refreshApplication };
}
