import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { BadgeCheck, CircleX, TriangleAlert } from 'lucide-react';
import PublicShell from './PublicShell';
import API_CONFIG from '../../config/api';
import { useLanguage } from '../../context/LanguageContext';
import { usePageMeta } from '../../utils/seo';

// Opened by scanning the QR code on a virtual student ID
export default function VerifyStudentPage() {
  usePageMeta({ title: 'Student ID check', path: '/verify', noindex: true });
  const { code } = useParams();
  const { lang } = useLanguage();
  const si = lang === 'si';
  const [state, setState] = useState({ status: 'loading' });

  useEffect(() => {
    let active = true;
    fetch(`${API_CONFIG.API_URL}/public/verify-student/${encodeURIComponent(code)}`)
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!active) return;
        if (res.ok && json.data) setState({ status: json.data.active ? 'active' : 'inactive', student: json.data });
        else setState({ status: res.status === 404 && json.code === 'NOT_GENUINE' ? 'invalid' : 'error' });
      })
      .catch(() => { if (active) setState({ status: 'error' }); });
    return () => { active = false; };
  }, [code]);

  const { status, student } = state;
  const view = {
    active: {
      Icon: BadgeCheck, tone: 'bg-emerald-600',
      title: si ? 'තහවුරු කළ ශිෂ්‍යයෙක්' : 'Verified student',
      text: si ? 'මෙය දැනට සක්‍රිය Edvora ශිෂ්‍යයෙකුගේ හැඳුනුම්පතකි.' : 'This ID belongs to a currently active Edvora student.',
    },
    inactive: {
      Icon: TriangleAlert, tone: 'bg-amber-600',
      title: si ? 'දැනට සක්‍රිය නැත' : 'Not currently active',
      text: si ? 'මෙම හැඳුනුම්පත දැනට වලංගු නැත.' : 'This ID is not valid at the moment.',
    },
    invalid: {
      Icon: CircleX, tone: 'bg-rose-600',
      title: si ? 'වලංගු හැඳුනුම්පතක් නොවේ' : 'Not a valid ID',
      text: si ? 'මෙම කේතය Edvora විසින් නිකුත් කළ එකක් නොවේ.' : 'This code was not issued by Edvora.',
    },
    error: {
      Icon: TriangleAlert, tone: 'bg-slate-600',
      title: si ? 'පරීක්ෂා කිරීමට නොහැකි විය' : 'Could not check this ID',
      text: si ? 'අන්තර්ජාල සම්බන්ධතාවය පරීක්ෂා කර නැවත උත්සාහ කරන්න.' : 'Check your internet connection and try again.',
    },
  }[status];

  const rows = student ? [
    [si ? 'නම' : 'Name', student.name],
    [si ? 'ශිෂ්‍ය අංකය' : 'Student ID', student.studentId],
    [si ? 'ශ්‍රේණිය' : 'Grade', student.grade],
    [si ? 'විෂය ධාරාව' : 'Stream', student.stream],
  ].filter(([, value]) => value) : [];

  return (
    <PublicShell>
      <div className="max-w-md mx-auto px-4 py-12">
        {!view ? (
          <p className="text-center text-sm text-slate-500">{si ? 'පරීක්ෂා කරමින්...' : 'Checking...'}</p>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className={`${view.tone} text-white px-6 py-7 text-center`}>
              <view.Icon className="w-12 h-12 mx-auto" />
              <h1 className="mt-3 text-xl font-bold">{view.title}</h1>
              <p className="mt-1 text-sm">{view.text}</p>
            </div>
            {rows.length > 0 && (
              <dl className="px-6 py-3 divide-y divide-slate-100">
                {rows.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 py-3 text-sm">
                    <dt className="text-slate-500">{label}</dt>
                    <dd className="font-semibold text-slate-900 text-right break-words min-w-0">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        )}
      </div>
    </PublicShell>
  );
}
