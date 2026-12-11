export const CURRENCIES = [
  { code: 'USD', symbol: '$', locale: 'en-US', decimals: 2 },
  { code: 'INR', symbol: '₹', locale: 'en-IN', decimals: 2 },
  { code: 'EUR', symbol: '€', locale: 'de-DE', decimals: 2 },
  { code: 'GBP', symbol: '£', locale: 'en-GB', decimals: 2 },
  { code: 'JPY', symbol: '¥', locale: 'ja-JP', decimals: 0 },
];

export function formatMoney(amount, currency) {
  return Number(amount || 0).toLocaleString(currency.locale, {
    minimumFractionDigits: currency.decimals,
    maximumFractionDigits: currency.decimals,
  });
}