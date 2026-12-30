import { useCallback, useEffect, useRef, useState } from 'react';
import { staffApi } from '../../utils/videoApi';

const REFRESH_MS = 20000;

// Loads one analytics answer and keeps it live: asks again every 20 seconds while the page
// is on screen, and at once when the user comes back to it. The last figures stay on screen
// while new ones load. `path` null = nothing to load.
export default function useAnalytics(path) {
  const [state, setState] = useState({ path: null, data: null, updatedAt: null, error: '' });
  const [loading, setLoading] = useState(false);
  const latest = useRef(0);
  const busyWith = useRef(null);

  const load = useCallback(async () => {
    if (!path || busyWith.current === path) return;
    latest.current += 1;
    const mine = latest.current;
    busyWith.current = path;
    setLoading(true);
    try {
      const res = await staffApi(path);
      if (mine === latest.current) setState({ path, data: res.data, updatedAt: new Date(), error: '' });
    } catch (e) {
      if (mine === latest.current) setState((s) => ({ ...s, path, error: e.message || 'Could not load the figures.' }));
    } finally {
      if (mine === latest.current) {
        busyWith.current = null;
        setLoading(false);
      }
    }
  }, [path]);

  useEffect(() => {
    load();
    const refresh = () => { if (!document.hidden) load(); };
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      // An answer still on its way belongs to the old filters: ignore it
      latest.current += 1;
      busyWith.current = null;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [load]);

  return { ...state, loading, stale: Boolean(state.data) && state.path !== path, reload: load };
}
