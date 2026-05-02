import { useEffect, useState, useCallback } from 'react';

const COMPUTED_URL = '/data/processed/computed.json';

/**
 * Fetches the precomputed dashboard payload written by the Vite plugin.
 * Returns { data, loading, error, isEmpty, refresh }.
 *
 * `isEmpty: true` means no profile.json yet (fresh install).
 */
export function useFinanceData() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${COMPUTED_URL}?t=${Date.now()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData(json);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const isEmpty = !!(data && data.empty);

  return { data: isEmpty ? null : data, loading, error, isEmpty, refresh };
}
