import { useMemo, useState } from 'react';
import { formatDateLabel, symbolFor } from '../../lib/formatters';

function defaultNextDate(dates) {
  if (dates.length === 0) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }
  const last = dates[dates.length - 1].slice(0, 7);
  const [y, m] = last.split('-').map(Number);
  const next = new Date(y, m, 1); // m is already +1 (zero-indexed → next month)
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
}

export default function SnapshotEntry({ accounts, categories, dates, onSaved }) {
  const [date, setDate] = useState(defaultNextDate(dates));
  const [values, setValues] = useState(() => {
    // Pre-fill with most-recent native values
    const init = {};
    const i = dates.length - 1;
    if (i >= 0) {
      for (const a of accounts) {
        const v = a.nativeValues?.[i];
        init[a.id] = v != null ? String(v) : '';
      }
    }
    return init;
  });
  const [status, setStatus] = useState(null);

  const grouped = useMemo(() => {
    const byCat = new Map();
    for (const a of accounts) {
      const cat = categories.find(c => c.id === a.category);
      const key = cat?.label || 'Uncategorised';
      if (!byCat.has(key)) byCat.set(key, []);
      byCat.get(key).push(a);
    }
    return [...byCat.entries()];
  }, [accounts, categories]);

  function setVal(id, v) { setValues(prev => ({ ...prev, [id]: v })); }

  async function save() {
    setStatus('saving');
    const balances = {};
    for (const [id, v] of Object.entries(values)) {
      const cleaned = (v || '').toString().replace(/,/g, '').trim();
      if (!cleaned) continue;
      const num = parseFloat(cleaned);
      if (!Number.isNaN(num)) balances[id] = num;
    }
    try {
      const res = await fetch('/api/snapshots', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date, balances }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || 'Save failed');
      setStatus('saved');
      onSaved?.();
    } catch (err) { setStatus('error:' + err.message); }
  }

  if (accounts.length === 0) {
    return <p className="text-sm text-ink-3">Add accounts first, then come back to record balances.</p>;
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <label className="text-xs uppercase tracking-wider text-ink-3">Month</label>
        <input
          type="month"
          value={date}
          onChange={e => setDate(e.target.value)}
          className="px-3 py-1.5 border border-rule rounded-md bg-white text-sm font-mono"
        />
        <span className="text-sm text-ink-3">{formatDateLabel(date)}</span>
      </div>

      {grouped.map(([label, list]) => (
        <div key={label} className="mb-5">
          <div className="text-[10px] font-medium uppercase tracking-widest text-ink-4 mb-2 pb-1.5 border-b border-rule">
            {label}
          </div>
          {list.map(a => (
            <div key={a.id} className="flex items-center gap-2 py-1.5">
              <span className="flex-1 text-sm text-ink-2 truncate">{a.name}</span>
              <span className="text-xs text-ink-4 w-10 text-right font-mono">{symbolFor(a.currency)}</span>
              <input
                type="text"
                inputMode="decimal"
                value={values[a.id] ?? ''}
                onChange={e => setVal(a.id, e.target.value)}
                className="w-32 px-3 py-1.5 border border-rule rounded-md font-mono text-sm text-right bg-white"
              />
              <span className="text-xs text-ink-4 w-10">{a.currency}</span>
            </div>
          ))}
        </div>
      ))}

      <div className="flex items-center justify-between pt-4 border-t border-rule">
        <span className="text-xs text-ink-4">{accounts.length} accounts</span>
        <div className="flex items-center gap-3">
          {status === 'saved' && <span className="text-sm text-accent-sage">✓ Saved</span>}
          {status?.startsWith('error') && <span className="text-sm text-accent-rose">{status.slice(6)}</span>}
          <button
            type="button"
            onClick={save}
            disabled={status === 'saving'}
            className="px-5 py-2 bg-ink-1 text-surface-0 rounded-md text-sm font-medium hover:bg-ink-2 disabled:opacity-50"
          >
            {status === 'saving' ? 'Saving…' : `Save ${formatDateLabel(date)}`}
          </button>
        </div>
      </div>
    </div>
  );
}
