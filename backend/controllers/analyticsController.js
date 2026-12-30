import { CLASS_TYPES, getClass, getOverview, getTeacher, readFilters } from '../services/analyticsService.js';

const answer = (read) => async (req, res) => {
  try {
    const ids = [req.params.id, req.query.teacher, req.query.class].filter(Boolean);
    if (ids.some((v) => typeof v !== 'string' || !/^[a-f0-9]{24}$/i.test(v))) {
      return res.status(400).json({ success: false, message: 'Invalid id' });
    }
    if (req.query.type && !CLASS_TYPES.includes(req.query.type)) {
      return res.status(400).json({ success: false, message: 'Invalid class type' });
    }
    const data = await read(req);
    if (!data) return res.status(404).json({ success: false, message: 'This teacher or class was not found.' });
    res.set('Cache-Control', 'no-store');
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Analytics error:', error);
    return res.status(500).json({ success: false, message: 'The analytics could not be loaded.' });
  }
};

// @route GET /api/super-admin/analytics?from=&to=&month=&teacher=&class=&type=
export const analyticsOverview = answer((req) => getOverview(readFilters(req.query)));

// @route GET /api/super-admin/analytics/teachers/:id
export const analyticsTeacher = answer((req) => getTeacher(req.params.id, readFilters(req.query)));

// @route GET /api/super-admin/analytics/classes/:id
export const analyticsClass = answer((req) => getClass(req.params.id, readFilters(req.query)));
