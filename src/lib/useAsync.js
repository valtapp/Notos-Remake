import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "@/lib/api";

/** Petit chargeur de données avec état, rechargement et annulation. */
export function useAsync(fn, deps = [], { immediate = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const runId = useRef(0);

  const run = useCallback(async (...args) => {
    const id = ++runId.current;
    setLoading(true);
    setError(null);
    try {
      const result = await fnRef.current(...args);
      if (id === runId.current) setData(result);
      return result;
    } catch (err) {
      if (id === runId.current) setError(err);
      return null;
    } finally {
      if (id === runId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (immediate) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, setData, loading, error, errorText: error ? errorMessage(error, "") : "", reload: run };
}

/** Appels visibles pendant un petit temps (états « occupé »). */
export function useBusy() {
  const [busy, setBusy] = useState(null);
  const wrap = useCallback(async (key, fn) => {
    setBusy(key);
    try {
      return await fn();
    } finally {
      setBusy(null);
    }
  }, []);
  return [busy, wrap];
}

export function extractList(payload, keys = ["accounts"]) {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    for (const key of keys) {
      if (Array.isArray(payload[key])) return payload[key];
    }
  }
  return [];
}
