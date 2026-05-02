import { useState } from 'react';
import { formatCurrency, formatCurrencyShort, formatDateLabel } from '../lib/formatters';
import Sparkline from '../components/Sparkline';
import Chevron from '../components/Chevron';

export default function BalanceSheet({ data }) {
  const { profile, snapshot, dates, accounts, categories, categoryTotals, computed } = data;
  const home = profile.homeCurrency;
  const [openCat, setOpenCat] = useState(null);

  if (!snapshot) {
    return <main className="mx-auto max-w-[1080px] px-6 py-12 text-ink-3">No snapshots yet.</main>;
  }

  const sortedCats = [...categories].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  const i = dates.length - 1;

  return (
    <main className="mx-auto max-w-[1080px] px-6 py-12 space-y-10">
      <header className="animate-fade-up">
        <p className="text-xs uppercase tracking-widest text-ink-3 mb-2">Balance sheet — {formatDateLabel(snapshot.date)}</p>
        <div className="grid grid-cols-3 gap-8">
          <Stat label="Total assets" value={snapshot.totalAssets} currency={home} sparkline={computed.totalAssets} />
          <Stat label="Total liabilities" value={snapshot.totalLiabilities} currency={home} sparkline={computed.totalLiabilities} />
          <Stat label="Net worth" value={snapshot.netWorth} currency={home} sparkline={computed.netWorth} accent />
        </div>
      </header>

      <section className="animate-fade-up">
        <h2 className="text-xs uppercase tracking-widest text-ink-3 mb-4">Categories</h2>
        <div className="rounded-lg border border-rule bg-surface-1 overflow-hidden">
          {sortedCats.map(cat => {
            const total = categoryTotals[cat.id]?.[i] || 0;
            const catAccounts = accounts.filter(a => a.category === cat.id);
            const isOpen = openCat === cat.id;
            return (
              <div key={cat.id} className="border-b border-rule last:border-b-0">
                <button
                  type="button"
                  onClick={() => setOpenCat(isOpen ? null : cat.id)}
                  className="w-full flex items-center gap-4 px-5 py-3.5 hover:bg-surface-2/40 transition-colors"
                >
                  <span className={`w-2 h-2 rounded-full ${cat.kind === 'liability' ? 'bg-accent-rose' : 'bg-accent-gold'}`} />
                  <span className="text-sm text-ink-1 font-medium flex-1 text-left">{cat.label}</span>
                  <span className="text-xs text-ink-4">{catAccounts.length} accounts</span>
                  <span className="font-mono text-sm text-ink-1 w-32 text-right">
                    {cat.kind === 'liability' ? '−' : ''}{formatCurrency(Math.abs(total), home)}
                  </span>
                  <Chevron open={isOpen} />
                </button>
                {isOpen && (
                  <div className="bg-surface-2/30 px-5 py-3 animate-fade-in">
                    {catAccounts.map(acct => (
                      <div key={acct.id} className="flex items-center gap-3 py-1.5 border-b border-rule/50 last:border-b-0">
                        <span className="text-sm text-ink-2 flex-1">{acct.name}</span>
                        <span className="text-xs text-ink-4 w-12">{acct.currency}</span>
                        <span className="font-mono text-xs text-ink-3 w-24 text-right">
                          {acct.currency !== home && acct.nativeValues[i] !== null
                            ? formatCurrency(acct.nativeValues[i], acct.currency) : ''}
                        </span>
                        <span className="font-mono text-sm text-ink-1 w-28 text-right">
                          {acct.values[i] !== null ? formatCurrency(acct.values[i], home) : '—'}
                        </span>
                      </div>
                    ))}
                    {catAccounts.length === 0 && (
                      <p className="text-xs text-ink-4 py-2">No accounts in this category yet.</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {dates.length >= 2 && (
        <section className="animate-fade-up">
          <h2 className="text-xs uppercase tracking-widest text-ink-3 mb-4">History</h2>
          <div className="overflow-x-auto rounded-lg border border-rule bg-surface-1">
            <table className="w-full text-sm">
              <thead className="bg-surface-2/50">
                <tr>
                  <th className="text-left px-4 py-2.5 font-medium text-ink-2">Date</th>
                  <th className="text-right px-4 py-2.5 font-medium text-ink-2">Assets</th>
                  <th className="text-right px-4 py-2.5 font-medium text-ink-2">Liabilities</th>
                  <th className="text-right px-4 py-2.5 font-medium text-ink-2">Net worth</th>
                </tr>
              </thead>
              <tbody>
                {dates.map((d, idx) => (
                  <tr key={d} className="border-t border-rule">
                    <td className="px-4 py-2 text-ink-2">{formatDateLabel(d)}</td>
                    <td className="px-4 py-2 text-right font-mono text-ink-1">{formatCurrencyShort(computed.totalAssets[idx], home)}</td>
                    <td className="px-4 py-2 text-right font-mono text-ink-3">{formatCurrencyShort(computed.totalLiabilities[idx], home)}</td>
                    <td className="px-4 py-2 text-right font-mono text-ink-1 font-medium">{formatCurrencyShort(computed.netWorth[idx], home)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}

function Stat({ label, value, currency, sparkline, accent }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wider text-ink-3 mb-1">{label}</p>
      <p className={`font-serif text-3xl ${accent ? 'text-accent-gold' : 'text-ink-1'} mb-2`}>
        {formatCurrency(value, currency)}
      </p>
      {sparkline && sparkline.length >= 2 && (
        <Sparkline values={sparkline} width={220} height={32} stroke={accent ? '#8C6415' : '#76767F'} />
      )}
    </div>
  );
}
