import { Plus, X } from 'lucide-react';

const EMPTY_LINK = { name: '', url: '' };

const inputClass = 'rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs min-w-0';

// Google Drive links for a class: value is [{ name, url }]. Rows without a link are not saved.
export default function ClassMaterialsField({ value, onChange }) {
  const rows = value.length ? value : [EMPTY_LINK];
  const update = (index, patch) => onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  return (
    <fieldset className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
      <legend className="px-1 font-semibold text-slate-700">Class Materials (Google Drive links)</legend>
      {rows.map((row, index) => (
        <div key={index} className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={row.name}
            onChange={(e) => update(index, { name: e.target.value })}
            placeholder="Name, e.g. Unit 1 Tute"
            aria-label={`Material ${index + 1} name`}
            className={`${inputClass} flex-1 basis-32`}
          />
          <input
            type="text"
            inputMode="url"
            value={row.url}
            onChange={(e) => update(index, { url: e.target.value })}
            placeholder="https://drive.google.com/..."
            aria-label={`Material ${index + 1} Google Drive link`}
            className={`${inputClass} flex-[2] basis-40`}
          />
          <button
            type="button"
            onClick={() => onChange(rows.filter((_, i) => i !== index))}
            aria-label={`Remove material ${index + 1}`}
            className="p-1.5 text-slate-400 hover:text-rose-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...rows, EMPTY_LINK])}
        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700"
      >
        <Plus className="w-3.5 h-3.5" /> Add another link
      </button>
      <p className="text-slate-500">
        In Google Drive, set sharing to &quot;Anyone with the link&quot; so students can open it. Only students in this class see the links here.
      </p>
    </fieldset>
  );
}
