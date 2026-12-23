import React, { useState } from 'react';
import { Settings, Coins, BadgePercent, KeyRound, Save, CheckCircle2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { staffApi } from '../../utils/videoApi';
import { useSettings } from '../../context/SettingsContext';

const GENERAL_KEY = 'edvora_general_settings';
const CURRENCY_KEY = 'edvora_currency_settings';

const DEFAULT_GENERAL = {
  timezone: 'Asia/Colombo (UTC+05:30)',
  dateFormat: 'YYYY-MM-DD',
};

const DEFAULT_CURRENCY = {
  currency: 'LKR',
  symbol: 'Rs',
  format: '1,234.00',
  decimals: '2',
};

const readJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return { ...fallback, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return fallback;
};

export default function GeneralSettingsView() {
  const [general, setGeneral] = useState(() => readJson(GENERAL_KEY, DEFAULT_GENERAL));
  const [currency, setCurrency] = useState(() => readJson(CURRENCY_KEY, DEFAULT_CURRENCY));

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPw, setShowPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  const { themeConfig, loading: loadingSettings, refreshSettings } = useSettings();
  const [feeDraft, setFeeDraft] = useState({}); // unsaved changes only
  const [savingFee, setSavingFee] = useState(false);
  const feeOn = feeDraft.on ?? themeConfig?.registrationFeeEnabled !== false;
  const feeAmount = feeDraft.amount ?? String(Number(themeConfig?.admissionFee) || 1000);

  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const showNotice = (msg) => {
    setErrorMsg('');
    setNotice(msg);
    setTimeout(() => setNotice(''), 3000);
  };

  const handleSaveGeneral = (e) => {
    e.preventDefault();
    try {
      localStorage.setItem(GENERAL_KEY, JSON.stringify(general));
    } catch {
      // ignore
    }
    showNotice('General settings saved successfully.');
  };

  const handleSaveCurrency = (e) => {
    e.preventDefault();
    try {
      localStorage.setItem(CURRENCY_KEY, JSON.stringify(currency));
    } catch {
      // ignore
    }
    showNotice('Currency settings saved successfully.');
  };

  const handleSaveFee = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSavingFee(true);
    try {
      await staffApi('/super-admin/settings', {
        method: 'PUT',
        body: { registrationFeeEnabled: feeOn, admissionFee: Number(feeAmount) },
      });
      await refreshSettings();
      setFeeDraft({});
      showNotice(feeOn ? 'Registration fee is on.' : 'Registration is now free.');
    } catch (err) {
      setErrorMsg(err.message || 'Could not save the registration fee.');
    } finally {
      setSavingFee(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!pwForm.currentPassword || !pwForm.newPassword || !pwForm.confirmPassword) {
      setErrorMsg('Please fill in all password fields.');
      return;
    }
    if (pwForm.newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setErrorMsg('New password and confirmation do not match.');
      return;
    }
    setSavingPw(true);
    try {
      await staffApi('/admin/auth/change-password', {
        method: 'PUT',
        body: { currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword },
      });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showNotice('Super Admin password updated successfully.');
    } catch (err) {
      setErrorMsg(err.message || 'Could not update the password.');
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      {notice && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {errorMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Registration Fee Card */}
      <form onSubmit={handleSaveFee} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <BadgePercent className="w-4 h-4 text-violet-600" />
          <h2 className="text-sm font-semibold text-slate-800">Registration Fee</h2>
        </div>

        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-slate-800">
              {feeOn ? 'On: Online students pay a registration fee' : 'Off: registration is free'}
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Switch off to give free registration as a promotion. Students who join while it is off are not asked for
              the fee after you switch it back on. Monthly class fees do not change.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={feeOn}
            aria-label="Registration fee"
            disabled={loadingSettings || savingFee}
            onClick={() => setFeeDraft((p) => ({ ...p, on: !feeOn }))}
            className={`relative w-11 h-6 rounded-full shrink-0 transition-colors disabled:opacity-60 ${feeOn ? 'bg-violet-600' : 'bg-slate-300'}`}
          >
            <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${feeOn ? 'translate-x-5' : ''}`} />
          </button>
        </div>

        {feeOn && (
          <div className="max-w-xs">
            <label htmlFor="registration-fee-amount" className="block text-xs font-semibold text-slate-700 mb-1">Fee amount (LKR)</label>
            <input
              id="registration-fee-amount"
              type="number"
              min="1"
              required
              value={feeAmount}
              onChange={(e) => setFeeDraft((p) => ({ ...p, amount: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loadingSettings || savingFee}
            className="disabled:opacity-60 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <Save className="w-3.5 h-3.5" /> {savingFee ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>

      {/* General Settings Card */}
      <form onSubmit={handleSaveGeneral} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Settings className="w-4 h-4 text-indigo-600" />
          <h2 className="text-sm font-semibold text-slate-800">General Settings</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Timezone</label>
            <select
              value={general.timezone}
              onChange={(e) => setGeneral((p) => ({ ...p, timezone: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="Asia/Colombo (UTC+05:30)">Asia/Colombo (UTC+05:30)</option>
              <option value="UTC (UTC+00:00)">UTC (UTC+00:00)</option>
              <option value="Asia/Dubai (UTC+04:00)">Asia/Dubai (UTC+04:00)</option>
              <option value="Asia/Singapore (UTC+08:00)">Asia/Singapore (UTC+08:00)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Date Format</label>
            <select
              value={general.dateFormat}
              onChange={(e) => setGeneral((p) => ({ ...p, dateFormat: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="DD MMM YYYY">DD MMM YYYY</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <Save className="w-3.5 h-3.5" /> Save
          </button>
        </div>
      </form>

      {/* Currency Card */}
      <form onSubmit={handleSaveCurrency} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Coins className="w-4 h-4 text-emerald-600" />
          <h2 className="text-sm font-semibold text-slate-800">Currency</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Currency</label>
            <select
              value={currency.currency}
              onChange={(e) => {
                const code = e.target.value;
                const symbols = { LKR: 'Rs', USD: '$', EUR: '€', GBP: '£' };
                setCurrency((p) => ({ ...p, currency: code, symbol: symbols[code] || p.symbol }));
              }}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="LKR">LKR</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Symbol</label>
            <input
              type="text"
              value={currency.symbol}
              onChange={(e) => setCurrency((p) => ({ ...p, symbol: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Format</label>
            <select
              value={currency.format}
              onChange={(e) => setCurrency((p) => ({ ...p, format: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="1,234.00">1,234.00</option>
              <option value="1.234,00">1.234,00</option>
              <option value="1 234.00">1 234.00</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Decimals</label>
            <input
              type="number"
              min="0"
              max="4"
              value={currency.decimals}
              onChange={(e) => setCurrency((p) => ({ ...p, decimals: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <Save className="w-3.5 h-3.5" /> Save
          </button>
        </div>
      </form>

      {/* Password Change Options Card */}
      <form onSubmit={handlePasswordChange} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-semibold text-slate-800">Password Change Options</h2>
          </div>
          <button
            type="button"
            onClick={() => setShowPw((v) => !v)}
            className="text-xs font-medium text-slate-500 hover:text-slate-700 flex items-center gap-1"
          >
            {showPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showPw ? 'Hide' : 'Show'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Current Password</label>
            <input
              type={showPw ? 'text' : 'password'}
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
              placeholder="Enter current password"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">New Password</label>
            <input
              type={showPw ? 'text' : 'password'}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
              placeholder="Minimum 6 characters"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm New Password</label>
            <input
              type={showPw ? 'text' : 'password'}
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))}
              placeholder="Re-enter new password"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPw}
            className="disabled:opacity-60 px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <KeyRound className="w-3.5 h-3.5" /> {savingPw ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
