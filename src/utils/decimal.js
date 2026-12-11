import DecimalBase from 'decimal.js';

/** Project-wide Decimal: 40 significant digits, commercial (half-up) rounding. */
export const Decimal = DecimalBase.clone({ precision: 40, rounding: DecimalBase.ROUND_HALF_UP });
