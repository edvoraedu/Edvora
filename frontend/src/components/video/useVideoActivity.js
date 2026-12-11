import { useCallback, useEffect, useState } from 'react';
import { staffApi } from '../../utils/videoApi';

// Loads statistics + paginated student activity for teacher or admin monitoring.
// statsPath / activityPath are API paths, filters is { courseId, lessonId, search, onlyFailures }.
export default function useVideoActivity({ statsPath, activityPath, filters }) {
  const [stats, setStats] = useState(null);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const { courseId = '', lessonId = '', search = '', onlyFailures = false } = filters;

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const q = new URLSearchParams();
    if (courseId) q.set('courseId', courseId);
    if (lessonId) q.set('lessonId', lessonId);
    if (search.trim()) q.set('search', search.trim());
    if (onlyFailures) q.set('onlyFailures', 'true');
    q.set('page', String(page));
    q.set('limit', '50');
    try {
      const statsQ = courseId ? `?courseId=${encodeURIComponent(courseId)}` : '';
      const [s, a] = await Promise.all([
        staffApi(`${statsPath}${statsQ}`),
        staffApi(`${activityPath}?${q.toString()}`),
      ]);
      setStats(s.data);
      setRows(a.data || []);
      setTotal(a.total || 0);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [statsPath, activityPath, courseId, lessonId, search, onlyFailures, page]);

  useEffect(() => {
    const t = setTimeout(load, search ? 350 : 0);
    return () => clearTimeout(t);
  }, [load, search]);

  useEffect(() => {
    setPage(1);
  }, [courseId, lessonId, search, onlyFailures]);

  return { stats, rows, total, page, setPage, loading, error, reload: load };
}
