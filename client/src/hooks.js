import { useCallback, useEffect, useState } from 'react';

/** Small data-fetching hook: { data, error, loading, reload } */
export function useFetch(fn, deps, { enabled = true } = {}) {
  const [state, setState] = useState({ data: null, error: '', loading: false });

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(fn, deps);

  const reload = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      setState({ data: await load(), error: '', loading: false });
    } catch (e) {
      setState({ data: null, error: e.message, loading: false });
    }
  }, [load]);

  useEffect(() => {
    if (enabled) reload();
  }, [reload, enabled]);

  return { ...state, reload };
}
