/**
 * Vite plugin: reads JSON files in `data/`, computes derived state,
 * writes `public/data/processed/computed.json`, and serves a write API
 * (POST /api/snapshot, /api/accounts, /api/objectives, /api/profile).
 *
 * On any change in `data/**`, recomputes and triggers HMR refresh.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve, relative, sep } from 'node:path';

const RATES_CACHE_FILE = '.exchange-rates-cache.json';
const RATES_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

// ── File helpers ────────────────────────────────────────────────────────────

function readJsonIfExists(path, fallback) {
  if (!existsSync(path)) return fallback;
  try {
    return JSON.parse(readFileSync(path, 'utf-8'));
  } catch (err) {
    console.warn(`[finance-data] Failed to parse ${path}: ${err.message}`);
    return fallback;
  }
}

function writeJson(path, obj) {
  writeFileSync(path, JSON.stringify(obj, null, 2) + '\n');
}

// ── FX ──────────────────────────────────────────────────────────────────────

/**
 * Fetch live FX rates from base currency to each quote currency.
 * Returns { [code]: rate } where rate * native = home.
 * Falls back to a local cache, then to identity rates with a warning.
 */
async function fetchExchangeRates(homeCurrency, quoteCurrencies, cacheDir) {
  const cachePath = join(cacheDir, RATES_CACHE_FILE);
  const cached = readJsonIfExists(cachePath, null);
  const fresh = cached
    && cached.home === homeCurrency
    && Date.now() - new Date(cached.fetchedAt).getTime() < RATES_TTL_MS
    && quoteCurrencies.every(c => c in cached.rates);

  if (fresh) return cached.rates;

  try {
    const res = await fetch(`https://api.exchangerate-api.com/v4/latest/${homeCurrency}`);
    if (!res.ok) throw new Error(`API ${res.status}`);
    const data = await res.json();
    // data.rates[X] = how many X you get for 1 home; we want home per native, so 1/that
    const rates = { [homeCurrency]: 1 };
    for (const code of quoteCurrencies) {
      if (data.rates[code] && data.rates[code] !== 0) {
        rates[code] = 1 / data.rates[code];
      } else {
        rates[code] = 1;
      }
    }
    writeJson(cachePath, { home: homeCurrency, rates, fetchedAt: new Date().toISOString() });
    return rates;
  } catch (err) {
    if (cached && cached.home === homeCurrency) {
      console.warn(`[finance-data] FX API failed (${err.message}); using cache from ${cached.fetchedAt}`);
      return cached.rates;
    }
    console.warn(`[finance-data] FX API failed (${err.message}) and no cache; using 1:1 rates`);
    const rates = { [homeCurrency]: 1 };
    for (const code of quoteCurrencies) rates[code] = 1;
    return rates;
  }
}

// ── Compute pipeline ────────────────────────────────────────────────────────

function loadAllData(dataDir) {
  const profile = readJsonIfExists(join(dataDir, 'profile.json'), null);
  const accounts = readJsonIfExists(join(dataDir, 'accounts.json'), []);
  const categories = readJsonIfExists(join(dataDir, 'categories.json'), []);
  const objectives = readJsonIfExists(join(dataDir, 'objectives.json'), []);

  const snapshotsDir = join(dataDir, 'snapshots');
  const snapshots = [];
  if (existsSync(snapshotsDir)) {
    for (const file of readdirSync(snapshotsDir).sort()) {
      if (!file.endsWith('.json')) continue;
      const snap = readJsonIfExists(join(snapshotsDir, file), null);
      if (snap && snap.date) snapshots.push(snap);
    }
  }
  snapshots.sort((a, b) => a.date.localeCompare(b.date));

  return { profile, accounts, categories, objectives, snapshots };
}

/**
 * Build the computed.json payload that the dashboard consumes.
 * Shape:
 * {
 *   profile,
 *   categories: [{ id, label, kind, order, color }],
 *   accounts: [{ id, name, category, currency, values, nativeValues }],
 *   dates: ["2026-01", ...],
 *   categoryTotals: { [categoryId]: number[] },        // home currency per date
 *   computed: {
 *     totalAssets: number[],
 *     totalLiabilities: number[],
 *     netWorth: number[],
 *   },
 *   snapshot: {                                         // latest date breakdown
 *     date, totalAssets, totalLiabilities, netWorth,
 *     assets: [{ accountId, name, category, currency, native, home }],
 *     liabilities: [...],
 *   },
 *   objectives,
 *   exchangeRates: { [code]: rate },
 *   updatedAt: ISO,
 * }
 */
function buildComputed({ profile, accounts, categories, snapshots, objectives, rates }) {
  const dates = snapshots.map(s => s.date);
  const categoryById = Object.fromEntries(categories.map(c => [c.id, c]));

  const accountSeries = accounts.map(acct => {
    const native = snapshots.map(s => {
      const v = s.balances?.[acct.id];
      return typeof v === 'number' ? v : null;
    });
    const rate = rates[acct.currency] ?? 1;
    const home = native.map(v => (v === null ? null : v * rate));
    return { ...acct, nativeValues: native, values: home };
  });

  // Category totals
  const categoryTotals = {};
  for (const cat of categories) categoryTotals[cat.id] = new Array(dates.length).fill(0);
  for (const acct of accountSeries) {
    const cat = categoryById[acct.category];
    if (!cat) continue;
    for (let i = 0; i < dates.length; i++) {
      const v = acct.values[i];
      if (v !== null) categoryTotals[cat.id][i] += v;
    }
  }

  // Net worth
  const totalAssets = new Array(dates.length).fill(0);
  const totalLiabilities = new Array(dates.length).fill(0);
  for (const cat of categories) {
    const totals = categoryTotals[cat.id];
    if (cat.kind === 'liability') {
      for (let i = 0; i < dates.length; i++) totalLiabilities[i] += totals[i];
    } else {
      for (let i = 0; i < dates.length; i++) totalAssets[i] += totals[i];
    }
  }
  const netWorth = dates.map((_, i) => totalAssets[i] - totalLiabilities[i]);

  // Latest snapshot breakdown
  let snapshot = null;
  if (dates.length > 0) {
    const i = dates.length - 1;
    const assets = [];
    const liabilities = [];
    for (const acct of accountSeries) {
      const native = acct.nativeValues[i];
      const home = acct.values[i];
      if (home === null) continue;
      const cat = categoryById[acct.category];
      const entry = {
        accountId: acct.id,
        name: acct.name,
        category: acct.category,
        categoryLabel: cat?.label ?? acct.category,
        currency: acct.currency,
        native,
        home,
      };
      if (cat?.kind === 'liability') liabilities.push(entry);
      else assets.push(entry);
    }
    snapshot = {
      date: dates[i],
      totalAssets: totalAssets[i],
      totalLiabilities: totalLiabilities[i],
      netWorth: netWorth[i],
      assets,
      liabilities,
    };
  }

  return {
    profile,
    categories,
    accounts: accountSeries,
    dates,
    categoryTotals,
    computed: { totalAssets, totalLiabilities, netWorth },
    snapshot,
    objectives,
    exchangeRates: rates,
    updatedAt: new Date().toISOString(),
  };
}

async function processData(dataDir, outputDir) {
  const { profile, accounts, categories, objectives, snapshots } = loadAllData(dataDir);

  // Empty state — write a marker the hook can detect
  if (!profile) {
    if (!existsSync(outputDir)) mkdirSync(outputDir, { recursive: true });
    writeJson(join(outputDir, 'computed.json'), { empty: true, reason: 'no-profile' });
    console.log('[finance-data] No profile.json — wrote empty marker.');
    return;
  }

  const homeCurrency = profile.homeCurrency || 'USD';
  const accountCurrencies = new Set(accounts.map(a => a.currency).filter(Boolean));
  const quoteCurrencies = [...new Set([
    ...(profile.quoteCurrencies || []),
    ...accountCurrencies,
  ])].filter(c => c && c !== homeCurrency);

  const rates = await fetchExchangeRates(homeCurrency, quoteCurrencies, dataDir);

  const computed = buildComputed({ profile, accounts, categories, snapshots, objectives, rates });

  if (!existsSync(outputDir)) mkdirSync(outputDir, { recursive: true });
  writeJson(join(outputDir, 'computed.json'), computed);
  console.log(
    `[finance-data] computed.json written — ${accounts.length} accounts, ${snapshots.length} snapshots, home=${homeCurrency}`
  );
}

// ── HTTP helpers ────────────────────────────────────────────────────────────

function readBody(req) {
  return new Promise((res, rej) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try { res(body ? JSON.parse(body) : {}); }
      catch (e) { rej(e); }
    });
    req.on('error', rej);
  });
}

function send(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

// ── Plugin ──────────────────────────────────────────────────────────────────

export default function financeDataPlugin() {
  let dataDir;
  let outputDir;

  return {
    name: 'finance-data',

    configResolved(config) {
      dataDir = resolve(config.root, 'data');
      outputDir = resolve(config.publicDir, 'data', 'processed');
      if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true });
    },

    async buildStart() {
      await processData(dataDir, outputDir);
    },

    configureServer(server) {
      const reprocess = async (label) => {
        try {
          await processData(dataDir, outputDir);
          if (label) console.log(`[finance-data] reprocessed (${label})`);
          server.ws.send({ type: 'full-reload' });
        } catch (err) {
          console.error('[finance-data] reprocess error:', err);
        }
      };

      // ── Profile ──
      server.middlewares.use('/api/profile', async (req, res) => {
        try {
          if (req.method === 'GET') {
            return send(res, 200, readJsonIfExists(join(dataDir, 'profile.json'), null));
          }
          if (req.method === 'POST' || req.method === 'PUT') {
            const body = await readBody(req);
            writeJson(join(dataDir, 'profile.json'), body);
            await reprocess('profile updated');
            return send(res, 200, { ok: true });
          }
          send(res, 405, { error: 'Method not allowed' });
        } catch (err) { send(res, 500, { error: err.message }); }
      });

      // ── Accounts ──
      server.middlewares.use('/api/accounts', async (req, res) => {
        try {
          const path = join(dataDir, 'accounts.json');
          if (req.method === 'GET') {
            return send(res, 200, readJsonIfExists(path, []));
          }
          if (req.method === 'PUT') {
            const body = await readBody(req);
            if (!Array.isArray(body)) return send(res, 400, { error: 'Expected array' });
            writeJson(path, body);
            await reprocess('accounts updated');
            return send(res, 200, { ok: true, count: body.length });
          }
          if (req.method === 'POST') {
            const body = await readBody(req);
            const list = readJsonIfExists(path, []);
            if (!body.id) return send(res, 400, { error: 'id required' });
            const idx = list.findIndex(a => a.id === body.id);
            if (idx >= 0) list[idx] = { ...list[idx], ...body };
            else list.push(body);
            writeJson(path, list);
            await reprocess('account upserted');
            return send(res, 200, { ok: true });
          }
          if (req.method === 'DELETE') {
            const body = await readBody(req);
            const list = readJsonIfExists(path, []).filter(a => a.id !== body.id);
            writeJson(path, list);
            await reprocess('account deleted');
            return send(res, 200, { ok: true });
          }
          send(res, 405, { error: 'Method not allowed' });
        } catch (err) { send(res, 500, { error: err.message }); }
      });

      // ── Categories ──
      server.middlewares.use('/api/categories', async (req, res) => {
        try {
          const path = join(dataDir, 'categories.json');
          if (req.method === 'GET') return send(res, 200, readJsonIfExists(path, []));
          if (req.method === 'PUT') {
            const body = await readBody(req);
            if (!Array.isArray(body)) return send(res, 400, { error: 'Expected array' });
            writeJson(path, body);
            await reprocess('categories updated');
            return send(res, 200, { ok: true });
          }
          send(res, 405, { error: 'Method not allowed' });
        } catch (err) { send(res, 500, { error: err.message }); }
      });

      // ── Objectives ──
      server.middlewares.use('/api/objectives', async (req, res) => {
        try {
          const path = join(dataDir, 'objectives.json');
          if (req.method === 'GET') return send(res, 200, readJsonIfExists(path, []));
          if (req.method === 'PUT') {
            const body = await readBody(req);
            if (!Array.isArray(body)) return send(res, 400, { error: 'Expected array' });
            writeJson(path, body);
            await reprocess('objectives updated');
            return send(res, 200, { ok: true });
          }
          if (req.method === 'POST') {
            const body = await readBody(req);
            if (!body.id) return send(res, 400, { error: 'id required' });
            const list = readJsonIfExists(path, []);
            const idx = list.findIndex(o => o.id === body.id);
            if (idx >= 0) list[idx] = { ...list[idx], ...body };
            else list.push(body);
            writeJson(path, list);
            await reprocess('objective upserted');
            return send(res, 200, { ok: true });
          }
          if (req.method === 'DELETE') {
            const body = await readBody(req);
            const list = readJsonIfExists(path, []).filter(o => o.id !== body.id);
            writeJson(path, list);
            await reprocess('objective deleted');
            return send(res, 200, { ok: true });
          }
          send(res, 405, { error: 'Method not allowed' });
        } catch (err) { send(res, 500, { error: err.message }); }
      });

      // ── Snapshots ──
      server.middlewares.use('/api/snapshots', async (req, res) => {
        try {
          const dir = join(dataDir, 'snapshots');
          if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

          if (req.method === 'GET') {
            const files = readdirSync(dir).filter(f => f.endsWith('.json')).sort();
            const list = files.map(f => readJsonIfExists(join(dir, f), null)).filter(Boolean);
            return send(res, 200, list);
          }
          if (req.method === 'POST' || req.method === 'PUT') {
            const body = await readBody(req);
            if (!body.date || !body.balances) {
              return send(res, 400, { error: 'date and balances required' });
            }
            // date can be YYYY-MM or YYYY-MM-DD; filename is YYYY-MM
            const ym = body.date.slice(0, 7);
            const path = join(dir, `${ym}.json`);
            writeJson(path, { date: body.date, balances: body.balances });
            await reprocess(`snapshot ${ym}`);
            return send(res, 200, { ok: true });
          }
          if (req.method === 'DELETE') {
            const body = await readBody(req);
            const ym = (body.date || '').slice(0, 7);
            if (!ym) return send(res, 400, { error: 'date required' });
            const path = join(dir, `${ym}.json`);
            if (existsSync(path)) rmSync(path);
            await reprocess(`snapshot ${ym} deleted`);
            return send(res, 200, { ok: true });
          }
          send(res, 405, { error: 'Method not allowed' });
        } catch (err) { send(res, 500, { error: err.message }); }
      });

      // ── Advisor reports ──
      server.middlewares.use('/api/advisor', async (req, res) => {
        try {
          const dir = join(dataDir, 'advisor');
          if (req.method === 'GET') {
            if (!existsSync(dir)) return send(res, 200, []);
            const files = readdirSync(dir).filter(f => f.endsWith('.md')).sort().reverse();
            const list = files.map(f => ({
              id: f.replace(/\.md$/, ''),
              date: f.replace(/\.md$/, ''),
              content: readFileSync(join(dir, f), 'utf-8'),
            }));
            return send(res, 200, list);
          }
          send(res, 405, { error: 'Method not allowed' });
        } catch (err) { send(res, 500, { error: err.message }); }
      });

      // Watch data directory for any change. Chokidar may emit posix paths
      // even on Windows, so normalize for comparison.
      server.watcher.add(dataDir);
      const dataDirNormal = dataDir.split(sep).join('/');
      const onChange = (file) => {
        const normal = file.split(sep).join('/');
        if (!normal.startsWith(dataDirNormal)) return;
        if (normal.includes('/processed/') || normal.endsWith(RATES_CACHE_FILE)) return;
        reprocess(`fs change: ${relative(dataDir, file)}`);
      };
      server.watcher.on('change', onChange);
      server.watcher.on('add', onChange);
      server.watcher.on('unlink', onChange);
    },
  };
}
