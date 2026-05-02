import { useState } from 'react';

function newId(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || `acct-${Date.now()}`;
}

export default function AccountsForm({ accounts, categories, onSaved }) {
  const [list, setList] = useState(accounts);
  const [status, setStatus] = useState(null);

  const update = (idx, patch) => setList(prev => prev.map((a, i) => i === idx ? { ...a, ...patch } : a));
  const remove = (idx) => setList(prev => prev.filter((_, i) => i !== idx));
  const add = () => setList(prev => [...prev, {
    id: `acct-${Date.now()}`, name: '', category: categories[0]?.id || '', currency: 'USD',
  }]);

  async function save() {
    setStatus('saving');
    // Auto-fill ids from name where missing
    const cleaned = list
      .filter(a => a.name?.trim())
      .map(a => ({ ...a, id: a.id || newId(a.name), name: a.name.trim(), currency: (a.currency || 'USD').toUpperCase() }));
    try {
      const res = await fetch('/api/accounts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleaned),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || 'Save failed');
      setStatus('saved');
      onSaved?.();
    } catch (err) { setStatus('error:' + err.message); }
  }

  return (
    <div>
      <div className="rounded-md border border-rule overflow-hidden bg-white">
        <table className="w-full text-sm">
          <thead className="bg-surface-2/60 text-ink-3 text-xs uppercase tracking-wider">
            <tr>
              <th className="text-left px-3 py-2 font-medium">Name</th>
              <th className="text-left px-3 py-2 font-medium w-44">Category</th>
              <th className="text-left px-3 py-2 font-medium w-24">Currency</th>
              <th className="px-3 py-2 w-10"></th>
            </tr>
          </thead>
          <tbody>
            {list.map((acct, i) => (
              <tr key={acct.id || i} className="border-t border-rule">
                <td className="px-2 py-1">
                  <input
                    className="w-full px-2 py-1.5 border border-transparent rounded focus:border-rule bg-transparent text-sm"
                    value={acct.name || ''}
                    onChange={e => update(i, { name: e.target.value })}
                    placeholder="e.g. Wise EUR"
                  />
                </td>
                <td className="px-2 py-1">
                  <select
                    className="w-full px-2 py-1.5 border border-rule rounded bg-white text-sm"
                    value={acct.category || ''}
                    onChange={e => update(i, { category: e.target.value })}
                  >
                    <option value="">—</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                </td>
                <td className="px-2 py-1">
                  <input
                    className="w-full px-2 py-1.5 border border-transparent rounded focus:border-rule bg-transparent text-sm font-mono uppercase"
                    value={acct.currency || ''}
                    onChange={e => update(i, { currency: e.target.value })}
                    maxLength={3}
                  />
                </td>
                <td className="px-2 py-1 text-center">
                  <button type="button" onClick={() => remove(i)} className="text-ink-4 hover:text-accent-rose text-lg leading-none">×</button>
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr><td colSpan={4} className="px-3 py-6 text-center text-sm text-ink-4">No accounts yet — add one below.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex items-center gap-3 mt-4">
        <button type="button" onClick={add} className="text-sm text-accent-gold hover:underline">+ Add account</button>
        <button
          type="button"
          onClick={save}
          disabled={status === 'saving'}
          className="ml-auto px-5 py-2 bg-ink-1 text-surface-0 rounded-md text-sm font-medium hover:bg-ink-2 disabled:opacity-50"
        >
          {status === 'saving' ? 'Saving…' : 'Save accounts'}
        </button>
        {status === 'saved' && <span className="text-sm text-accent-sage">✓ Saved</span>}
        {status?.startsWith('error') && <span className="text-sm text-accent-rose">{status.slice(6)}</span>}
      </div>
    </div>
  );
}
