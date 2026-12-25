"use client";

import { useCallback, useEffect, useState } from "react";
import type { ApiError } from "@/lib/api";
import { toApiError } from "@/lib/errors";

/**
 * Loads data with `load` (memoise it with useCallback; a new function means a new request).
 * A slow earlier response never overwrites a later one. `reload` refetches without flashing
 * the loading state.
 */
export function useResource<T>(load: () => Promise<T>) {
  const [result, setResult] = useState<{
    load?: () => Promise<T>;
    data?: T;
    error?: ApiError;
  }>({});
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let current = true;
    load().then(
      (data) => current && setResult({ load, data }),
      (cause) => current && setResult({ load, error: toApiError(cause) }),
    );
    return () => {
      current = false;
    };
  }, [load, version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);
  /** Applies a server response to the loaded data without another request. */
  const mutate = useCallback((change: (data: T) => T) => {
    setResult((current) =>
      current.data === undefined ? current : { ...current, data: change(current.data) },
    );
  }, []);
  const loading = result.load !== load;
  return {
    /** While `loading` is true this still holds the previous result, if any. */
    data: result.data,
    error: loading ? undefined : result.error,
    loading,
    reload,
    mutate,
  };
}
