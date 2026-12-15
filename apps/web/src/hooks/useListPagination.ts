import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

const pageSizes = [5, 10, 20, 50];
const defaultLimit = 10;

export function useListPagination() {
  const [params, setParams] = useSearchParams();
  const requestedPage = Number(params.get("page"));
  const requestedLimit = Number(params.get("limit"));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const limit = pageSizes.includes(requestedLimit) ? requestedLimit : defaultLimit;

  const update = useCallback((
    patch: Record<string, string | null>,
    options?: { replace?: boolean; preventScrollReset?: boolean },
  ) => {
    setParams((current) => {
      const next = new URLSearchParams(current);
      for (const [key, value] of Object.entries(patch)) {
        if (value === null) next.delete(key);
        else next.set(key, value);
      }
      return next;
    }, options);
  }, [setParams]);

  return {
    params,
    page,
    limit,
    pageSizes,
    update,
    setPage: (next: number) => update({ page: next > 1 ? String(next) : null }),
    setLimit: (next: number) => update({ page: null, limit: next === defaultLimit ? null : String(next) }),
  };
}
