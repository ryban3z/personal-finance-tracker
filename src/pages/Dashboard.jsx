import { formatCurrency, formatCurrencyShort, formatDateLabel, formatPercent } from '../lib/formatters';
import Sparkline from '../components/Sparkline';

export default function Dashboard({ data, onNavigate }) {
  const { profile, snapshot, computed, dates, categories, categoryTotals, objectives } = data;
  const home = profile.homeCurrency;

  if (!snapshot) {
    return (
      <main className="mx-auto max-w-[1080px] px-6 py-12">
        <h1 className="font-serif text-4xl mb-2">Hello{profile.name ? `, ${profile.name}` : ''}.</h1>
        <p className="text-ink-3 mb-8">No snapshots yet. Add your first month's balances on the{' '}
          <button className="text-accent-gold underline" onClick={() => onNavigate('tools')}>Tools page</button>{' '}
          or ask Claude in your terminal.
        </p>
      </main>
    );
  }

  const i = dates.length - 1;
  const prev = dates.length >= 2 ? computed.netWorth[i - 1] : null;
  const change = prev !== null ? snapshot.netWorth - prev : null;
  const changePct = prev ? change / Math.abs(prev) : null;

  const assetCategories = categories
    .filter(c => c.kind !== 'liability')
    .map(c => ({ ...c, value: categoryTotals[c.id]?.[i] || 0 }))
    .filter(c => Math.abs(c.value) > 0)
    .sort((a, b) => b.value - a.value);

  const totalAssetForPct = assetCategories.reduce((s, c) => s + c.value, 0) || 1;

  return (
    <main className="mx-auto max-w-[1080px] px-6 py-12 space-y-12">
      {/* Headline */}
      <section className="animate-fade-up">
        <p className="text-xs uppercase tracking-widest text-ink-3 mb-2">Net worth — {formatDateLabel(snapshot.date)}</p>
        <div className="flex items-end gap-6 flex-wrap">
          <h1 className="font-serif text-6xl text-ink-1 leading-none">
            {formatCurrency(snapshot.netWorth, home)}
          </h1>
          {change !== null && (
            <div className={`pb-2 text-sm ${change >= 0 ? 'text-accent-sage' : 'text-accent-rose'}`}>
              {change >= 0 ? '▲' : '▼'} {formatCurrency(Math.abs(change), home)}
              {changePct !== null && <span className="ml-1 text-ink-3">({formatPercent(Math.abs(changePct))})</span>}
              <span className="text-ink-4 ml-1">vs last month</span>
            </div>
          )}
        </div>
        {dates.length >= 2 && (
          <div className="mt-6">
            <Sparkline values={computed.netWorth} width={680} height={56} strokeWidth={1.5} />
          </div>
        )}
      </section>

      {/* Allocation */}
      <section className="animate-fade-up">
        <h2 className="text-xs uppercase tracking-widest text-ink-3 mb-4">Allocation by category</h2>
        <div className="space-y-2">
          {assetCategories.map(c => {
            const pct = c.value / totalAssetForPct;
            return (
              <div key={c.id} className="flex items-center gap-4">
                <span className="w-40 text-sm text-ink-2 truncate">{c.label}</span>
                <div className="flex-1 h-1.5 bg-surface-2 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-accent-gold transition-[width] duration-500"
                    style={{ width: `${pct * 100}%` }}
                  />
                </div>
                <span className="w-28 text-right font-mono text-sm text-ink-1">{formatCurrencyShort(c.value, home)}</span>
                <span className="w-12 text-right font-mono text-xs text-ink-3">{formatPercent(pct, 0)}</span>
              </div>
            );
          })}
        </div>
        <div className="mt-4 pt-3 border-t border-rule flex justify-between text-sm">
          <span className="text-ink-3">Liabilities</span>
          <span className="font-mono text-ink-1">{formatCurrency(snapshot.totalLiabilities, home)}</span>
        </div>
      </section>

      {/* Objectives */}
      {objectives && objectives.length > 0 && (
        <section className="animate-fade-up">
          <h2 className="text-xs uppercase tracking-widest text-ink-3 mb-4">Objectives</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {objectives.map(o => {
              const pct = o.targetAmount ? Math.min(1, (o.fundedAmount || 0) / o.targetAmount) : 0;
              return (
                <div key={o.id} className="rounded-lg border border-rule bg-surface-1 p-5">
                  <h3 className="font-serif text-xl text-ink-1 mb-1">{o.label}</h3>
                  {o.notes && <p className="text-sm text-ink-3 mb-3">{o.notes}</p>}
                  <div className="h-1 bg-surface-2 rounded-full overflow-hidden mb-2">
                    <div className="h-full bg-accent-sage" style={{ width: `${pct * 100}%` }} />
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="font-mono text-ink-2">
                      {formatCurrencyShort(o.fundedAmount || 0, o.currency || home)} / {formatCurrencyShort(o.targetAmount, o.currency || home)}
                    </span>
                    <span className="font-mono text-ink-3">{formatPercent(pct, 0)}</span>
                  </div>
                  {o.deadline && <p className="text-xs text-ink-4 mt-2">by {o.deadline}</p>}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}
