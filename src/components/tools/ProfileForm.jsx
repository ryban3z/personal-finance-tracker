import { useState } from 'react';

const COMMON_CURRENCIES = ['USD', 'EUR', 'GBP', 'AUD', 'NZD', 'CAD', 'CHF', 'JPY'];

export default function ProfileForm({ profile, onSaved }) {
  const [name, setName] = useState(profile.name || '');
  const [home, setHome] = useState(profile.homeCurrency || 'USD');
  const [quotesText, setQuotesText] = useState((profile.quoteCurrencies || []).join(', '));
  const [status, setStatus] = useState(null);

  async function save() {
    setStatus('saving');
    const quoteCurrencies = quotesText.split(',').map(s => s.trim().toUpperCase()).filter(Boolean);
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...profile, name, homeCurrency: home.toUpperCase(), quoteCurrencies }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || 'Save failed');
      setStatus('saved');
      onSaved?.();
    } catch (err) {
      setStatus('error:' + err.message);
    }
  }

  return (
    <div className="space-y-4">
      <Field label="Name">
        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          className="w-full px-3 py-2 border border-rule rounded-md bg-white text-sm"
        />
      </Field>
      <Field label="Home currency" hint="The dashboard's reporting currency.">
        <input
          type="text"
          list="common-currencies"
          value={home}
          onChange={e => setHome(e.target.value)}
          className="w-32 px-3 py-2 border border-rule rounded-md bg-white text-sm font-mono uppercase"
        />
        <datalist id="common-currencies">
          {COMMON_CURRENCIES.map(c => <option key={c} value={c} />)}
        </datalist>
      </Field>
      <Field label="Quote currencies" hint="Comma-separated. Currencies of accounts you hold abroad. Auto-includes anything used by an account.">
        <input
          type="text"
          value={quotesText}
          onChange={e => setQuotesText(e.target.value)}
          placeholder="EUR, USD"
          className="w-full px-3 py-2 border border-rule rounded-md bg-white text-sm font-mono uppercase"
        />
      </Field>
      <div className="flex items-center gap-3 pt-2">
        <button
          type="button"
          onClick={save}
          disabled={status === 'saving'}
          className="px-5 py-2 bg-ink-1 text-surface-0 rounded-md text-sm font-medium hover:bg-ink-2 disabled:opacity-50"
        >
          {status === 'saving' ? 'Saving…' : 'Save profile'}
        </button>
        {status === 'saved' && <span className="text-sm text-accent-sage">✓ Saved</span>}
        {status?.startsWith('error') && <span className="text-sm text-accent-rose">{status.slice(6)}</span>}
      </div>
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <div>
      <label className="block text-xs uppercase tracking-wider text-ink-3 mb-1.5">{label}</label>
      {children}
      {hint && <p className="text-xs text-ink-4 mt-1">{hint}</p>}
    </div>
  );
}
