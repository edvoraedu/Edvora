import mongoose from 'mongoose';
import { getClass, getOverview, getTeacher, readFilters } from '../services/analyticsService.js';

const answer = (read) => async (req, res) => {
  try {
    if (req.params.id && !mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid id' });
    }
    const data = await read(req);
    if (!data) return res.status(404).json({ success: false, message: 'Not found' });
    res.set('Cache-Control', 'no-store');
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Analytics error:', error);
    return res.status(500).json({ success: false, message: 'The analytics could not be loaded.' });
  }
};

// @route GET /api/super-admin/analytics?from=&to=&month=
export const analyticsOverview = answer((req) => getOverview(readFilters(req.query)));

// @route GET /api/super-admin/analytics/teachers/:id
export const analyticsTeacher = answer((req) => getTeacher(req.params.id, readFilters(req.query)));

// @route GET /api/super-admin/analytics/classes/:id
export const analyticsClass = answer((req) => getClass(req.params.id, readFilters(req.query)));
