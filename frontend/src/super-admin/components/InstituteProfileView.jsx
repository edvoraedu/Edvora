import React, { useState, useRef } from 'react';
import { Upload, Building2, CheckCircle2 } from 'lucide-react';
import edvoraLogo from '../../images/logo.jpg';

const DEFAULT_PROFILE = {
  instituteName: 'EDVORA Institute of Higher Studies',
  tagline: 'Learning Beyond Limits',
  registrationNo: 'INST-2026-0042',
  address: '123 Main Street, Colombo 03, Sri Lanka',
  contact: '011 234 5678',
  email: 'info@edvora.lk',
  description:
    'A premier learning institute offering structured physical and online classes for secondary and advanced level students.',
  logoUrl: edvoraLogo,
};

const STORAGE_KEY = 'edvora_institute_profile';

export default function InstituteProfileView() {
  const [savedProfile, setSavedProfile] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...DEFAULT_PROFILE, ...JSON.parse(raw) } : DEFAULT_PROFILE;
    } catch {
      return DEFAULT_PROFILE;
    }
  });

  const [form, setForm] = useState(savedProfile);
  const [statusMsg, setStatusMsg] = useState('');
  const fileInputRef = useRef(null);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (statusMsg) setStatusMsg('');
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, logoUrl: String(reader.result || '') }));
      setStatusMsg('');
    };
    reader.readAsDataURL(file);
  };

  const handleCancel = () => {
    setForm(savedProfile);
    setStatusMsg('');
  };

  const handleSave = (e) => {
    e.preventDefault();
    setSavedProfile(form);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    } catch {
      // ignore storage quota errors
    }
    setStatusMsg('Institute profile changes saved successfully.');
  };

  return (
    <div className="space-y-5">
      {statusMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6"
      >
        <div className="flex flex-col md:flex-row gap-6">
          {/* Left: Logo Box */}
          <div className="w-full md:w-44 shrink-0">
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/60 flex flex-col items-center gap-3">
              <span className="text-[0.75rem] font-bold uppercase tracking-wider text-slate-500">
                Logo
              </span>
              <div className="w-28 h-28 rounded-xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shadow-sm">
                {form.logoUrl ? (
                  <img
                    src={form.logoUrl}
                    alt="Institute Logo"
                    className="w-full h-full object-contain p-1"
                  />
                ) : (
                  <Building2 className="w-10 h-10 text-indigo-400" />
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-1.5 px-3 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Upload className="w-3.5 h-3.5 text-indigo-600" />
                Upload
              </button>
            </div>
          </div>

          {/* Right: Form Fields */}
          <div className="flex-1 space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Institute Name
                </label>
                <input
                  type="text"
                  value={form.instituteName}
                  onChange={handleChange('instituteName')}
                  placeholder="Enter institute name"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Tagline
                </label>
                <input
                  type="text"
                  value={form.tagline}
                  onChange={handleChange('tagline')}
                  placeholder="Enter tagline"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Registration No
              </label>
              <input
                type="text"
                value={form.registrationNo}
                onChange={handleChange('registrationNo')}
                placeholder="Enter registration number"
                className="w-full sm:w-1/2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Address
              </label>
              <input
                type="text"
                value={form.address}
                onChange={handleChange('address')}
                placeholder="Enter institute address"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Contact
                </label>
                <input
                  type="text"
                  value={form.contact}
                  onChange={handleChange('contact')}
                  placeholder="Enter contact number"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={handleChange('email')}
                  placeholder="Enter email address"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Description
              </label>
              <textarea
                rows={4}
                value={form.description}
                onChange={handleChange('description')}
                placeholder="Write a brief description of the institute..."
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleCancel}
            className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm"
          >
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}
