import { Decimal } from './decimal.js';
import { toPersianDigits } from './numbers.js';

export const escapeHtml = (text) =>
  String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Display helpers bound to one user's settings. Rounding happens only here. */
export function createFormatter(settings, timezone = 'Asia/Tehran') {
  const localize = (s) => (settings.digits === 'FA' ? toPersianDigits(s) : s);
  const group = (s) => {
    if (!settings.grouping) return s;
    const [int, frac] = s.split('.');
    const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return frac ? `${grouped}.${frac}` : grouped;
  };
  const currency = settings.currency === 'RIAL' ? 'ریال' : 'تومان';
  const factor = settings.currency === 'RIAL' ? 10 : 1;
  const amount = (value, places) => localize(group(new Decimal(value).times(factor).toFixed(places)));

  return {
    currency,
    /** Plain quantity or rate: shown as entered, never currency-converted. */
    number: (value, maxPlaces = 8) =>
      localize(group(new Decimal(value).toDecimalPlaces(maxPlaces).toFixed())),
    /** Per-AED prices use the chosen precision. */
    unit: (value) => `${amount(value, settings.precision)} ${currency}`,
    /** Totals are whole currency units. */
    total: (value) => `${amount(value, 0)} ${currency}`,
    text: (value) => localize(String(value)),
    date: (date) => {
      const parts = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {
        timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      }).formatToParts(new Date(date));
      const get = (type) => parts.find((p) => p.type === type).value;
      return localize(`${get('year')}/${get('month')}/${get('day')} - ${get('hour')}:${get('minute')}`);
    },
  };
}
