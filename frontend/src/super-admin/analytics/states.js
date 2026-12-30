// Colours checked for colour-blind readers; states always carry a written label too
export const COLORS = { violet: '#6D28D9', orange: '#f47230', aqua: '#00b894', good: '#0aac23', warning: '#fbb315', critical: '#dc3c3d' };

// How a student's monthly fee for one class stands
export const FEE_STATES = {
  paid: { label: 'Paid', color: COLORS.good, badge: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
  waiting: { label: 'Slip to check', color: COLORS.warning, badge: 'border-amber-200 bg-amber-50 text-amber-800' },
  unpaid: { label: 'Not paid', color: COLORS.critical, badge: 'border-rose-200 bg-rose-50 text-rose-800' },
  institute: { label: 'Physical (pays at institute)', color: '#475569', badge: 'border-slate-200 bg-slate-50 text-slate-700' },
  free: { label: 'Free Card', color: '#94a3b8', badge: 'border-slate-200 bg-slate-50 text-slate-700' },
  noFee: { label: 'Class has no fee set', color: '#cbd5e1', badge: 'border-slate-200 bg-slate-50 text-slate-700' },
};
export const feeParts = (fees) => Object.entries(FEE_STATES).map(([key, s]) => ({ label: s.label, color: s.color, value: fees[key] }));
