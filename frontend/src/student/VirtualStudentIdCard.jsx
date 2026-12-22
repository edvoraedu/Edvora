import React, { useEffect, useRef, useState } from 'react';
import { Download, IdCard } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import edvoraBadge from '../images/logo-badge.png';
import { getImageUrl } from '../utils/imageUtils';
import { CARD_HEIGHT, CARD_WIDTH, drawVirtualStudentId } from '../utils/virtualStudentId';

// The student's virtual ID. Pass the profile returned by the server: the card
// only appears once the registration is approved (registrationStatus Active).
export default function VirtualStudentIdCard({ student }) {
  const { lang } = useLanguage();
  const { instituteLogo } = useSettings();
  const si = lang === 'si';
  const canvasRef = useRef(null);
  const [error, setError] = useState('');
  const approved = student?.registrationStatus === 'Active' && Boolean(student?.studentId);

  useEffect(() => {
    if (!approved || !canvasRef.current) return undefined;
    let current = true;
    // Draw off screen first so a slow older drawing never replaces a newer one
    const buffer = document.createElement('canvas');
    drawVirtualStudentId(buffer, student, {
      photoUrl: getImageUrl(student.profileImage) || '',
      logoUrl: getImageUrl(instituteLogo, 300) || '',
      defaultLogoUrl: edvoraBadge,
    })
      .then(() => {
        const canvas = canvasRef.current;
        if (!current || !canvas) return;
        canvas.width = buffer.width;
        canvas.height = buffer.height;
        canvas.getContext('2d').drawImage(buffer, 0, 0);
      })
      .catch(() => { if (current) setError(si ? 'හැඳුනුම්පත පෙන්වීමට නොහැකි විය.' : 'Could not show the ID card.'); });
    return () => { current = false; };
  }, [approved, student, si, instituteLogo]);

  if (!approved) return null;

  const download = () => {
    setError('');
    canvasRef.current.toBlob((blob) => {
      if (!blob) {
        setError(si ? 'බාගත කිරීමට නොහැකි විය. නැවත උත්සාහ කරන්න.' : 'Could not download the card. Please try again.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Edvora-Student-ID-${student.studentId}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <IdCard className="w-4 h-4 text-violet-600" />
          <h3 className="font-bold text-slate-900 text-sm">{si ? 'මගේ ශිෂ්‍ය හැඳුනුම්පත' : 'My Student ID'}</h3>
        </div>
        <button
          type="button"
          onClick={download}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold transition-colors"
        >
          <Download className="w-4 h-4" /> {si ? 'බාගන්න' : 'Download'}
        </button>
      </div>
      <div className="p-4 sm:p-6">
        <canvas
          ref={canvasRef}
          width={CARD_WIDTH}
          height={CARD_HEIGHT}
          role="img"
          aria-label={`Edvora Student ID: ${student.name || ''}, ${student.studentId}`}
          className="block w-full max-w-[560px] h-auto mx-auto drop-shadow-md"
        />
        {student.verifyUrl && (
          <p className="mt-4 text-center text-xs text-slate-500">
            {si ? 'QR කේතය ස්කෑන් කළ විට මෙය සැබෑ Edvora හැඳුනුම්පතක් බව තහවුරු වේ.' : 'Scanning the QR code confirms that this is a genuine Edvora ID.'}
          </p>
        )}
        {error && <p className="mt-3 text-center text-xs text-rose-600">{error}</p>}
      </div>
    </section>
  );
}
