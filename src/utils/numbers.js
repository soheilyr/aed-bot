const PERSIAN = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC = '٠١٢٣٤٥٦٧٨٩';

export function toLatinDigits(text) {
  return String(text)
    .replace(/[۰-۹]/g, (d) => String(PERSIAN.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC.indexOf(d)));
}

export function toPersianDigits(text) {
  return String(text).replace(/\d/g, (d) => PERSIAN[Number(d)]);
}

/**
 * Turns user input into a plain decimal string, or null when it is not an
 * unambiguous non-negative number. Never guesses: "3,6725" is rejected.
 * With { money: true } "82.000" is rejected too, because it may mean 82 thousand.
 */
export function normalizeNumber(input, { money = false } = {}) {
  if (typeof input !== 'string' || input.length > 40) return null;
  let s = toLatinDigits(input)
    .trim()
    .replace(/[‌‎‏]/g, '')
    .replace(/٫/g, '.')
    .replace(/[٬،]/g, ',')
    .replace(/\//g, '.'); // "/" is the usual handwritten Persian decimal mark
  if (money && /^\d{1,3}(\.\d{3})+$/.test(s)) return null;
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
  return /^\d+(\.\d+)?$/.test(s) ? s : null;
}
