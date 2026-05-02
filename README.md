# Personal Finance Tracker

A local, private personal finance dashboard designed to be set up and maintained through a conversation with [Claude Code](https://claude.ai/code).

There is no signup. No backend. No server. No telemetry. Your data lives in JSON files in `data/`, which is gitignored. The dashboard is just a window onto those files.

## What it gives you

- **Dashboard** — net worth at a glance, allocation by category, progress toward your objectives.
- **Balance Sheet** — every account, every month, in your home currency (auto-converted from native).
- **Tools** — a form-based way to add accounts, edit your profile, and record monthly balances.
- **Advisor** — a place where Claude writes you a markdown advisor report each month, kept in `data/advisor/`.

The killer feature: you don't fight a UI to set it up. You run `claude` in the terminal and have a conversation. Claude reads `CLAUDE.md`, knows the data schema, and writes your accounts, balances, and goals into the right files. The dashboard updates live as you talk.

## Quickstart

```bash
git clone <this-repo> personal-finance-tracker
cd personal-finance-tracker
npm install
npm run dev          # dashboard at http://localhost:5173
```

Then in a second terminal:

```bash
claude               # https://claude.ai/code if you don't have it
```

Say to Claude: **"help me set up my finances"** — it will walk you through the rest.

### Want to look around first?

```bash
npm run sample       # copies data/sample/ → data/
```

Refresh the dashboard. You'll see a six-month example with multi-currency accounts, objectives, and a sample advisor report. Delete `data/` (everything except `.gitkeep`) when you want to start fresh with your own data.

## How it works

1. You (or Claude) edits files in `data/` — `profile.json`, `accounts.json`, `categories.json`, `snapshots/YYYY-MM.json`, `objectives.json`, `advisor/YYYY-MM.md`.
2. The Vite dev plugin (`vite-plugin-finance-data.mjs`) watches that directory. On any change it:
   - Loads all JSON files
   - Fetches FX rates from your home currency to each foreign currency you hold
   - Computes totals, category breakdowns, and a current-month snapshot
   - Writes `public/data/processed/computed.json`
   - Triggers a browser reload
3. The React app reads `computed.json` and renders.

The plugin also exposes a few HTTP endpoints (`/api/snapshots`, `/api/accounts`, `/api/objectives`, `/api/profile`) so the in-browser Tools forms can write back to disk. These are dev-only — there is no production server.

## Privacy

- `data/` is in `.gitignore`. Only `data/sample/` (committed example) is tracked.
- FX rates are fetched from `exchangerate-api.com` (no auth, no signup) and cached locally for 6 hours.
- Nothing leaves your machine besides the FX request.

## Design

- **React + Vite** for the UI.
- **Tailwind** with an editorial light theme — Instrument Serif for headlines, DM Sans for body, DM Mono for numbers.
- No charting library; sparklines are inline SVG.

## Project structure

```
personal-finance-tracker/
├── data/                       # your data (gitignored)
│   └── sample/                 # demo data (committed)
├── public/data/processed/      # generated; gitignored
├── scripts/seed-sample.mjs     # `npm run sample`
├── src/
│   ├── components/             # Navigation, EmptyState, Sparkline, Chevron, tools/
│   ├── hooks/useFinanceData.js # reads computed.json
│   ├── lib/formatters.js       # currency / date helpers
│   ├── pages/                  # Dashboard, BalanceSheet, Advisor, Tools
│   ├── App.jsx
│   └── main.jsx
├── vite-plugin-finance-data.mjs  # the heart of the data pipeline
├── CLAUDE.md                   # how Claude Code should act in this repo
├── tailwind.config.js
└── package.json
```

## License

MIT.
