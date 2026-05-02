import { useEffect, useState } from 'react';
import { marked } from 'marked';
import { formatDateLabel } from '../lib/formatters';

export default function Advisor() {
  const [reports, setReports] = useState(null);
  const [error, setError] = useState(null);
  const [activeId, setActiveId] = useState(null);

  useEffect(() => {
    fetch('/api/advisor')
      .then(r => r.json())
      .then(list => {
        setReports(list);
        if (list.length > 0) setActiveId(list[0].id);
      })
      .catch(e => setError(e.message));
  }, []);

  if (error) {
    return <main className="mx-auto max-w-[1080px] px-6 py-12 text-accent-rose text-sm">Failed to load advisor reports: {error}</main>;
  }
  if (reports === null) {
    return <main className="mx-auto max-w-[1080px] px-6 py-12 text-ink-3 text-sm">Loading…</main>;
  }
  if (reports.length === 0) {
    return (
      <main className="mx-auto max-w-[760px] px-6 py-20 animate-fade-up">
        <h1 className="font-serif text-4xl text-ink-1 mb-4">Advisor</h1>
        <p className="text-ink-2 leading-relaxed">
          No advisor reports yet. Ask Claude in your terminal: <code className="font-mono text-sm bg-surface-2 px-1.5 py-0.5 rounded">"write an advisor report for this month"</code>.
          Reports are markdown files in <code className="font-mono text-sm bg-surface-2 px-1.5 py-0.5 rounded">data/advisor/YYYY-MM.md</code> and will appear here.
        </p>
      </main>
    );
  }

  const active = reports.find(r => r.id === activeId);

  return (
    <main className="mx-auto max-w-[1080px] px-6 py-12 grid grid-cols-12 gap-8 animate-fade-up">
      <aside className="col-span-3">
        <h2 className="text-xs uppercase tracking-widest text-ink-3 mb-3">Reports</h2>
        <ul className="space-y-1">
          {reports.map(r => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => setActiveId(r.id)}
                className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                  r.id === activeId ? 'bg-accent-gold/10 text-accent-gold font-medium' : 'text-ink-2 hover:bg-surface-2'
                }`}
              >
                {formatDateLabel(r.date)}
              </button>
            </li>
          ))}
        </ul>
      </aside>
      <article className="col-span-9 markdown" dangerouslySetInnerHTML={{ __html: active ? marked.parse(active.content) : '' }} />
    </main>
  );
}
