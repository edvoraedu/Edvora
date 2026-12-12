import React from 'react';
import { useNavigate } from 'react-router-dom';
import { PromoStatsPanel } from './RegisteredStudentsView';

// Promo code analytics: how many students signed up with each code.
// Click a code to see those students.
export default function PromoCodesView() {
  const navigate = useNavigate();
  return (
    <div className="space-y-4 text-xs">
      <div>
        <h2 className="text-lg font-bold text-slate-900">Promo Code Analytics</h2>
        <p className="text-slate-500">Students who entered a promo code at registration. Click a code to list its students.</p>
      </div>
      <PromoStatsPanel onPick={(code) => navigate(`/super-admin/admissions/registrations?promo=${encodeURIComponent(code)}&status=all`)} />
    </div>
  );
}
