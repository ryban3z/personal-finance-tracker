/**
 * Shown when no data has been set up yet (no profile.json).
 * Walks the user through running Claude Code to onboard.
 */
export default function EmptyState() {
  return (
    <div className="mx-auto max-w-[720px] px-6 py-20 animate-fade-up">
      <h1 className="font-serif text-5xl text-ink-1 mb-4">Welcome.</h1>
      <p className="text-ink-2 text-lg leading-relaxed mb-10">
        This dashboard is empty because you haven't set up your finances yet. It's designed to be set up
        through a conversation with Claude Code, not by editing files by hand.
      </p>

      <ol className="space-y-6">
        <Step n={1} title="Open a terminal in this folder">
          You're already running <code className="font-mono text-sm bg-surface-2 px-1.5 py-0.5 rounded">npm run dev</code>.
          Open a second terminal in the same directory.
        </Step>
        <Step n={2} title="Run Claude Code">
          <code className="font-mono text-sm bg-surface-2 px-1.5 py-0.5 rounded">claude</code> — install from{' '}
          <a className="text-accent-gold underline" href="https://claude.ai/code" target="_blank" rel="noreferrer">claude.ai/code</a> if you don't have it.
        </Step>
        <Step n={3} title="Say: “help me set up my finances”">
          Claude will read this repo's <code className="font-mono text-sm bg-surface-2 px-1.5 py-0.5 rounded">CLAUDE.md</code> and walk
          you through your home currency, accounts, balances, and goals — writing each answer to <code className="font-mono text-sm bg-surface-2 px-1.5 py-0.5 rounded">data/</code>.
          This dashboard will populate as you go.
        </Step>
      </ol>

      <p className="mt-10 text-sm text-ink-3">
        Just want to look around first? Run <code className="font-mono text-xs bg-surface-2 px-1.5 py-0.5 rounded">npm run sample</code>{' '}
        in your terminal to load example data, then refresh this page.
      </p>
    </div>
  );
}

function Step({ n, title, children }) {
  return (
    <li className="flex gap-4">
      <span className="font-serif text-2xl text-accent-gold w-8 shrink-0">{n}</span>
      <div>
        <h3 className="text-base font-semibold text-ink-1 mb-1">{title}</h3>
        <p className="text-ink-2 leading-relaxed">{children}</p>
      </div>
    </li>
  );
}
