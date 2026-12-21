import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, CheckCircle2, GripVertical, X, Calendar } from 'lucide-react';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DEFAULT_SLOTS = ['08:00–09:00', '09:00–10:00', '10:00–11:00', '13:00–14:00'];
const CLASS_OPTIONS = ['6', '7', '8', '9', '10', '11', '12', '13'];
const DEFAULT_SUBJECTS = ['Maths', 'Science', 'English', 'ICT', 'Sinhala', 'Tamil Literature'];
const STORAGE_KEY = 'edvora_timetables';

const getActiveYear = () => {
  try {
    const raw = localStorage.getItem('edvora_academic_years');
    if (raw) {
      const active = JSON.parse(raw).find((y) => y.status === 'Active');
      if (active?.year) return active.year;
    }
  } catch {
    // ignore
  }
  return String(new Date().getFullYear());
};

const getSubjectsPool = () => {
  try {
    const raw = localStorage.getItem('edvora_subjects');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed.map((s) => s.name);
    }
  } catch {
    // ignore
  }
  return DEFAULT_SUBJECTS;
};

const getMonday = (date) => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
};

const formatWeekRange = (mondayDate) => {
  const start = new Date(mondayDate);
  const end = new Date(mondayDate);
  end.setDate(start.getDate() + 6);
  const opts = { month: 'short', day: 'numeric' };
  return `${start.toLocaleDateString('en-US', opts)} – ${end.toLocaleDateString('en-US', opts)}`;
};

const weekKeyFromDate = (mondayDate) => {
  const d = new Date(mondayDate);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const INITIAL_DATA = {
  '2026__10': {
    slots: DEFAULT_SLOTS,
    recurring: {
      '08:00–09:00__Mon': 'Maths',
      '08:00–09:00__Tue': 'Science',
      '08:00–09:00__Wed': 'Maths',
      '08:00–09:00__Thu': 'English',
      '08:00–09:00__Fri': 'Science',
      '09:00–10:00__Mon': 'English',
      '09:00–10:00__Tue': 'Maths',
      '09:00–10:00__Wed': 'Science',
      '09:00–10:00__Thu': 'Maths',
      '09:00–10:00__Fri': 'ICT',
    },
    extraSlots: {},
  },
};

export default function TimetableManagementView() {
  const activeYear = getActiveYear();
  const subjectsPool = getSubjectsPool();

  const [selectedClass, setSelectedClass] = useState('10');
  const [weekMonday, setWeekMonday] = useState(() => getMonday(new Date()));
  const [store, setStore] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : INITIAL_DATA;
    } catch {
      return INITIAL_DATA;
    }
  });

  const [dragSubject, setDragSubject] = useState('');
  const [slotModal, setSlotModal] = useState(false);
  const [newSlotTime, setNewSlotTime] = useState('15:00–16:00');
  const [newSlotScope, setNewSlotScope] = useState('extra'); // 'recurring' | 'extra'
  const [newSlotDay, setNewSlotDay] = useState('Sat');
  const [newSlotSubject, setNewSlotSubject] = useState(subjectsPool[0] || 'Maths');
  const [notice, setNotice] = useState('');

  const classKey = `${activeYear}__${selectedClass}`;
  const currentWeekKey = weekKeyFromDate(weekMonday);
  const classRecord = store[classKey] || {
    slots: DEFAULT_SLOTS,
    recurring: {},
    extraSlots: {},
  };

  const weekExtras = classRecord.extraSlots?.[currentWeekKey] || {};
  const extraSlotTimes = Array.from(
    new Set(Object.keys(weekExtras).map((k) => k.split('__')[0]))
  ).filter((t) => !classRecord.slots.includes(t));

  const allSlots = [...classRecord.slots, ...extraSlotTimes];

  const updateClassRecord = (updater) => {
    setStore((prev) => {
      const existing = prev[classKey] || { slots: DEFAULT_SLOTS, recurring: {}, extraSlots: {} };
      return { ...prev, [classKey]: updater(existing) };
    });
    setNotice('');
  };

  const setCellSubject = (slot, day, subject, isExtraRow) => {
    const cellKey = `${slot}__${day}`;
    if (isExtraRow) {
      updateClassRecord((rec) => ({
        ...rec,
        extraSlots: {
          ...rec.extraSlots,
          [currentWeekKey]: {
            ...(rec.extraSlots?.[currentWeekKey] || {}),
            [cellKey]: subject,
          },
        },
      }));
    } else {
      updateClassRecord((rec) => ({
        ...rec,
        recurring: {
          ...rec.recurring,
          [cellKey]: subject,
        },
      }));
    }
  };

  const handleDrop = (slot, day, isExtraRow) => {
    if (!dragSubject) return;
    setCellSubject(slot, day, dragSubject === 'CLEAR' ? '' : dragSubject, isExtraRow);
    setDragSubject('');
  };

  const handleAddTimeSlot = (e) => {
    e.preventDefault();
    const cleanTime = newSlotTime.trim();
    if (!cleanTime) return;

    if (newSlotScope === 'recurring') {
      updateClassRecord((rec) => ({
        ...rec,
        slots: rec.slots.includes(cleanTime) ? rec.slots : [...rec.slots, cleanTime],
        recurring: {
          ...rec.recurring,
          [`${cleanTime}__${newSlotDay}`]: newSlotSubject,
        },
      }));
    } else {
      updateClassRecord((rec) => ({
        ...rec,
        extraSlots: {
          ...rec.extraSlots,
          [currentWeekKey]: {
            ...(rec.extraSlots?.[currentWeekKey] || {}),
            [`${cleanTime}__${newSlotDay}`]: newSlotSubject,
          },
        },
      }));
    }
    setSlotModal(false);
  };

  const handleSave = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // ignore
    }
    setNotice(`Timetable saved for Grade ${selectedClass} (Academic Year ${activeYear}).`);
  };

  const shiftWeek = (days) => {
    setWeekMonday((prev) => {
      const next = new Date(prev);
      next.setDate(next.getDate() + days);
      return next;
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Class &amp; Batch › Timetable Management
          </h1>
          <p className="text-xs text-slate-500">
            Weekly schedule repeats across every month of Academic Year {activeYear}. Add extra time slots for special/revision classes.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSlotModal(true)}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5 text-indigo-600" /> Add Extra Time Slot
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm"
          >
            Save Timetable
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Controls + Drag Palette */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-700">Class:</span>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold"
              >
                {CLASS_OPTIONS.map((c) => (
                  <option key={c} value={c}>Grade {c}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
              <button type="button" onClick={() => shiftWeek(-7)} className="p-1 hover:bg-white rounded">
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="font-semibold text-slate-800 px-1">
                Week: {formatWeekRange(weekMonday)}
              </span>
              <button type="button" onClick={() => shiftWeek(7)} className="p-1 hover:bg-white rounded">
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-semibold">
            <Calendar className="w-3.5 h-3.5" /> Year {activeYear} (Recurring)
          </span>
        </div>

        {/* Draggable Subject Chips */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <span className="text-[0.75rem] font-bold text-slate-500 uppercase">Drag &amp; Drop Subject:</span>
          {subjectsPool.map((sub) => (
            <span
              key={sub}
              draggable
              onDragStart={() => setDragSubject(sub)}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg font-semibold cursor-grab active:cursor-grabbing"
            >
              <GripVertical className="w-3 h-3" /> {sub}
            </span>
          ))}
          <span
            draggable
            onDragStart={() => setDragSubject('CLEAR')}
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-600 border border-slate-200 rounded-lg font-semibold cursor-grab"
          >
            — Clear
          </span>
        </div>
      </div>

      {/* Timetable Grid */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-center text-xs">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase">
            <tr>
              <th className="p-3 text-left w-36">Time</th>
              {DAYS.map((d) => (
                <th key={d} className="p-3">{d}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {allSlots.map((slot) => {
              const isExtraRow = extraSlotTimes.includes(slot);
              return (
                <tr key={slot} className={isExtraRow ? 'bg-amber-50/40' : ''}>
                  <td className="p-3 text-left font-bold text-slate-800 whitespace-nowrap">
                    <div>{slot}</div>
                    {isExtraRow && (
                      <span className="text-[0.6875rem] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
                        Extra (This Week)
                      </span>
                    )}
                  </td>
                  {DAYS.map((day) => {
                    const cellKey = `${slot}__${day}`;
                    const value = isExtraRow
                      ? weekExtras[cellKey] || ''
                      : weekExtras[cellKey] || classRecord.recurring[cellKey] || '';
                    return (
                      <td
                        key={day}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDrop(slot, day, isExtraRow)}
                        className="p-2 border-l border-slate-100"
                      >
                        <select
                          value={value}
                          onChange={(e) => setCellSubject(slot, day, e.target.value, isExtraRow)}
                          className={`w-full text-center rounded-lg px-1.5 py-1.5 font-semibold focus:outline-none ${
                            value
                              ? 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                              : 'bg-slate-50/50 text-slate-400 border border-transparent hover:border-slate-200'
                          }`}
                        >
                          <option value="">—</option>
                          {subjectsPool.map((sub) => (
                            <option key={sub} value={sub}>{sub}</option>
                          ))}
                        </select>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add Extra Time Slot Modal */}
      {slotModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleAddTimeSlot} className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-sm font-bold text-slate-900">Add Extra Time Slot</h2>
              <button type="button" onClick={() => setSlotModal(false)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Time Slot</label>
              <input
                type="text"
                required
                value={newSlotTime}
                onChange={(e) => setNewSlotTime(e.target.value)}
                placeholder="e.g. 15:00–16:30"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Day</label>
                <select value={newSlotDay} onChange={(e) => setNewSlotDay(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Subject</label>
                <select value={newSlotSubject} onChange={(e) => setNewSlotSubject(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  {subjectsPool.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Schedule Scope</label>
              <select value={newSlotScope} onChange={(e) => setNewSlotScope(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <option value="extra">This week only (Extra Class)</option>
                <option value="recurring">Every week in Academic Year {activeYear}</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setSlotModal(false)} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold">Add Slot</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
