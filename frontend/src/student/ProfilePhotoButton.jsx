import React, { useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { studentApi } from '../utils/videoApi';
import { makeProfilePhoto } from '../utils/profilePhoto';

// Lets the student add or change their profile photo (also shown on the ID card)
export default function ProfilePhotoButton({ hasPhoto, onUploaded }) {
  const { lang } = useLanguage();
  const si = lang === 'si';
  const inputRef = useRef(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // so the same file can be picked again
    if (!file) return;
    setError('');
    setSaving(true);
    try {
      let image;
      try {
        image = await makeProfilePhoto(file);
      } catch {
        setError(si ? 'මෙම ඡායාරූපය භාවිතා කළ නොහැක. JPG හෝ PNG ඡායාරූපයක් තෝරන්න.' : 'This photo could not be opened. Please choose a JPG or PNG photo.');
        return;
      }
      const res = await studentApi('/students/me/profile-image', { method: 'POST', body: { image } });
      onUploaded(res.data.user);
    } catch (err) {
      setError(err.message || (si ? 'ඡායාරූපය සුරැකීමට නොහැකි විය.' : 'Could not save the photo.'));
    } finally {
      setSaving(false);
    }
  };

  let label = hasPhoto ? 'Change photo' : 'Add photo';
  if (si) label = hasPhoto ? 'ඡායාරූපය වෙනස් කරන්න' : 'ඡායාරූපයක් එක් කරන්න';
  if (saving) label = si ? 'සුරකිමින්...' : 'Saving...';

  return (
    <div>
      <input ref={inputRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
      <button
        type="button"
        disabled={saving}
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 rounded-lg text-xs font-semibold transition-colors disabled:opacity-60"
      >
        <Camera className="w-4 h-4" /> {label}
      </button>
      {error && <p role="alert" className="mt-1.5 text-xs text-rose-600">{error}</p>}
    </div>
  );
}
