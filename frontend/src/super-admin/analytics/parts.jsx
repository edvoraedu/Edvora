import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Download, Search } from 'lucide-react';
import { COLORS, FEE_STATES } from './states';
import { compact, downloadCsv, keyLabel, num } from './format';

export function Card({ title, note, action, children, className = '' }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">{title}</h3>
            {note && <p className="mt-0.5 text-xs text-slate-500">{note}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

// `before`: the same figure for the period just before, for the "vs" line
export function Tile({ label, value, note, now, before }) {
  const change = before > 0 ? Math.round(((now - before) / before) * 100) : null;
  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className="mt-1 break-words text-xl font-bold text-slate-900">{value}</div>
      {change !== null && (
        <div className={`mt-1 inline-flex items-center gap-1 text-xs font-semibold ${change >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
          {change >= 0 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
          {Math.abs(change)}% vs the period before
        </div>
      )}
      {note && <div className="mt-1 text-xs text-slate-500">{note}</div>}
    </div>
  );
}

export const Tiles = ({ children }) => <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>;
export const Empty = ({ children = 'Nothing recorded for this period.' }) => (
  <p className="py-8 text-center text-xs text-slate-500">{children}</p>
);

const niceMax = (value) => {
  if (value <= 4) return 4;
  const power = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 4, 5, 8, 10].map((x) => x * power).find((x) => x >= value);
};

const Legend = ({ series }) => (
  <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1">
    {series.map((s) => (
      <span key={s.key} className="inline-flex items-center gap-1.5 text-xs text-slate-600">
        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
        {s.label}
      </span>
    ))}
  </div>
);

// Columns over time, stacked when there is more than one series.
// rows: [{ key: '2026-12-31' | '2026-12', ...values }]
export function ColumnChart({ rows, series, format = num, label }) {
  const [active, setActive] = useState(-1);
  const total = (r) => series.reduce((t, s) => t + (r[s.key] || 0), 0);
  const top = Math.max(0, ...rows.map(total));
  if (!top) return <Empty />;
  const max = niceMax(top);
  const step = Math.ceil(rows.length / 6);
  const shown = rows[active];
  return (
    <div>
      {series.length > 1 && <Legend series={series} />}
      <div className="flex gap-2">
        <div className="relative h-52 w-9 shrink-0 text-right text-[0.6875rem] tabular-nums text-slate-500" aria-hidden="true">
          {[4, 3, 2, 1, 0].map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: `${100 - t * 25}%` }}>{compact((max / 4) * t)}</span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-52" role="group" aria-label={label} onMouseLeave={() => setActive(-1)}>
            {[1, 2, 3, 4].map((t) => (
              <div key={t} className="absolute inset-x-0 border-t border-slate-100" style={{ bottom: `${t * 25}%` }} />
            ))}
            <div className="absolute inset-0 flex border-b border-slate-300">
              {rows.map((r, i) => (
                <div
                  key={r.key}
                  tabIndex={0}
                  role="img"
                  aria-label={`${keyLabel(r.key, true)}: ${series.map((s) => `${s.label} ${format(r[s.key])}`).join(', ')}`}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(-1)}
                  className={`flex h-full min-w-0 flex-1 flex-col-reverse items-center gap-0.5 px-px outline-none ${active === i ? 'bg-violet-50' : ''}`}
                >
                  {series.filter((s) => r[s.key] > 0).map((s, n, drawn) => (
                    <div
                      key={s.key}
                      className={`w-full max-w-[1.25rem] shrink-0 ${n === drawn.length - 1 ? 'rounded-t' : ''}`}
                      style={{ height: `calc(${(r[s.key] / max) * 100}% - ${n ? 2 : 0}px)`, minHeight: 2, background: s.color }}
                    />
                  ))}
                </div>
              ))}
            </div>
            {shown && (
              <div
                className="pointer-events-none absolute top-0 z-10 w-max max-w-[14rem] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg"
                style={active < rows.length / 2
                  ? { left: `${((active + 1) / rows.length) * 100}%` }
                  : { right: `${((rows.length - active) / rows.length) * 100}%` }}
              >
                <div className="mb-1 font-semibold text-slate-500">{keyLabel(shown.key, true)}</div>
                {series.map((s) => (
                  <div key={s.key} className="flex items-center gap-2">
                    <span className="h-0.5 w-3" style={{ background: s.color }} />
                    <span className="font-bold text-slate-900">{format(shown[s.key])}</span>
                    <span className="text-slate-500">{s.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="mt-1 flex text-[0.6875rem] text-slate-500" aria-hidden="true">
            {rows.map((r, i) => (
              <div key={r.key} className="relative h-4 min-w-0 flex-1">
                {i % step === 0 && (
                  <span className={`absolute whitespace-nowrap ${i ? 'left-1/2 -translate-x-1/2' : 'left-0'}`}>{keyLabel(r.key)}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// Ranked bars. rows: [{ name, value, note }]
export function Bars({ rows, format = num, limit = 8, color = COLORS.violet }) {
  const [all, setAll] = useState(false);
  const max = Math.max(0, ...rows.map((r) => r.value));
  if (!max) return <Empty />;
  return (
    <div>
      <ul className="space-y-2.5">
        {(all ? rows : rows.slice(0, limit)).map((r, i) => (
          <li key={`${r.name}-${i}`} className="text-xs" title={r.note ? `${r.name}: ${format(r.value)} (${r.note})` : undefined}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate text-slate-700">{r.name}</span>
              <span className="shrink-0 font-semibold tabular-nums text-slate-900">{format(r.value)}</span>
            </div>
            <div className="mt-1 h-2 rounded-r bg-slate-100">
              <div className="h-2 rounded-r" style={{ width: `${(r.value / max) * 100}%`, background: r.muted ? '#94a3b8' : color }} />
            </div>
          </li>
        ))}
      </ul>
      {rows.length > limit && (
        <button type="button" onClick={() => setAll(!all)} className="mt-3 text-xs font-semibold text-violet-700 hover:underline">
          {all ? 'Show fewer' : `Show all ${rows.length}`}
        </button>
      )}
    </div>
  );
}

// One whole in parts, with every part written out below it
export function Split({ parts, format = num }) {
  const total = parts.reduce((t, p) => t + p.value, 0);
  return (
    <div>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-slate-100">
        {parts.filter((p) => p.value > 0).map((p) => (
          <div key={p.label} title={`${p.label}: ${format(p.value)}`} style={{ width: `${(p.value / total) * 100}%`, background: p.color }} />
        ))}
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs sm:grid-cols-3">
        {parts.map((p) => (
          <div key={p.label} className="flex items-center justify-between gap-2">
            <dt className="inline-flex min-w-0 items-center gap-1.5 text-slate-600">
              <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: p.color }} />
              {p.label}
            </dt>
            <dd className="font-semibold tabular-nums text-slate-900">{format(p.value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export const FeeBadge = ({ state }) => (FEE_STATES[state]
  ? <span className={`inline-block whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[0.6875rem] font-semibold ${FEE_STATES[state].badge}`}>{FEE_STATES[state].label}</span>
  : <span className="text-slate-400">—</span>);

const compareValues = (a, b) => {
  const blank = (v) => v === null || v === undefined || v === '';
  if (blank(a) || blank(b)) return blank(a) - blank(b);
  return typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b));
};

// columns: [{ label, value: row => sortable, show?: row => node, csv?: row => cell, right?, csvOnly? }]
export function DataTable({ columns, rows, name, onRow, sortBy = 0, sortDown = true, pageSize = 25, empty }) {
  const [sort, setSort] = useState({ index: sortBy, down: sortDown });
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(pageSize);
  const found = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q ? rows.filter((r) => columns.some((c) => String(c.csv ? c.csv(r) : c.value(r) ?? '').toLowerCase().includes(q))) : rows;
    const get = columns[sort.index].value;
    const blank = (v) => v === null || v === undefined || v === '';
    return [...list].sort((a, b) => {
      const [x, y] = [get(a), get(b)];
      // Rows without a value stay at the bottom in both directions
      return blank(x) || blank(y) || !sort.down ? compareValues(x, y) : compareValues(y, x);
    });
  }, [rows, columns, search, sort]);

  if (!rows.length) return <Empty>{empty || 'Nothing to show yet.'}</Empty>;
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <label className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            aria-label="Search this table"
            className="w-48 rounded-lg border border-slate-200 py-1.5 pl-8 pr-3 text-xs focus:outline-none focus:ring-2 focus:ring-violet-200"
          />
        </label>
        <button
          type="button"
          onClick={() => downloadCsv(name, columns, found)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-3.5 w-3.5" /> Excel (CSV)
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 text-[0.6875rem] text-slate-500">
            <tr>
              {columns.map((c, i) => !c.csvOnly && (
                <th key={c.label} className={`px-2.5 py-2 font-semibold ${c.right ? 'text-right' : ''}`} aria-sort={sort.index === i ? (sort.down ? 'descending' : 'ascending') : undefined}>
                  <button type="button" className="inline-flex items-center gap-1 whitespace-nowrap hover:text-slate-900" onClick={() => setSort((s) => ({ index: i, down: s.index === i ? !s.down : Boolean(c.right) }))}>
                    {c.label}
                    {sort.index === i && (sort.down ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {found.slice(0, limit).map((r) => (
              <tr
                key={r.id || r.code}
                onClick={onRow ? () => onRow(r) : undefined}
                className={onRow ? 'cursor-pointer hover:bg-violet-50/60' : ''}
              >
                {columns.map((c, i) => !c.csvOnly && (
                  <td key={c.label} className={`px-2.5 py-2.5 align-top ${c.right ? 'whitespace-nowrap text-right tabular-nums' : ''}`}>
                    {i === 0 && onRow
                      ? <button type="button" className="text-left font-semibold text-violet-700 hover:underline">{c.show ? c.show(r) : c.value(r)}</button>
                      : c.show ? c.show(r) : c.value(r) || (c.right ? 0 : '—')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!found.length && <Empty>No match for this search.</Empty>}
      {found.length > limit && (
        <button type="button" onClick={() => setLimit(limit + 100)} className="mt-3 text-xs font-semibold text-violet-700 hover:underline">
          Show more ({found.length - limit} left)
        </button>
      )}
    </div>
  );
}
