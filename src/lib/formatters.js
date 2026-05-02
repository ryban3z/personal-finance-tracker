/**
 * Locale-aware currency + number formatters.
 * Home currency comes from profile.json; pass it in.
 */

const LOCALE_BY_CURRENCY = {
  AUD: 'en-AU', NZD: 'en-NZ',
  USD: 'en-US', CAD: 'en-CA',
  GBP: 'en-GB',
  EUR: 'en-IE', // generic euro locale; could be en-IE/de-DE/fr-FR — symbol placement matters less than format
  CHF: 'de-CH',
  JPY: 'ja-JP',
};

const CURRENCY_SYMBOL = {
  AUD: '$', NZD: '$', USD: '$', CAD: '$',
  GBP: '£', EUR: '€', CHF: 'CHF', JPY: '¥',
};

export function localeFor(currency) {
  return LOCALE_BY_CURRENCY[currency] || 'en-US';
}

export function symbolFor(currency) {
  return CURRENCY_SYMBOL[currency] || currency + ' ';
}

export function formatCurrency(amount, currency = 'USD', { fractionDigits = 0 } = {}) {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '—';
  return new Intl.NumberFormat(localeFor(currency), {
    style: 'currency',
    currency,
    maximumFractionDigits: fractionDigits,
  }).format(amount);
}

export function formatCurrencyShort(value, currency = 'USD') {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const sym = symbolFor(currency);
  if (Math.abs(value) >= 1_000_000) return `${sym}${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `${sym}${Math.round(value / 1000)}k`;
  return `${sym}${Math.round(value)}`;
}

export function formatPercent(decimal, digits = 1) {
  if (decimal === null || decimal === undefined || Number.isNaN(decimal)) return '—';
  return `${(decimal * 100).toFixed(digits)}%`;
}

export function formatDateLabel(yyyymmdd) {
  // Accept "YYYY-MM" or "YYYY-MM-DD"
  if (!yyyymmdd) return '';
  const [y, m] = yyyymmdd.split('-');
  const date = new Date(Number(y), Number(m) - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}
