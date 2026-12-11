const CALCULATION_COLUMNS = [
  'id', 'createdAt', 'directPrice', 'usdtPrice', 'aedRate', 'usdtFeePct', 'conversionFeePct',
  'networkFeeUsdt', 'fixedCosts', 'directCommissionPct', 'usdtAmount', 'directCost', 'usdtCost',
  'cheapestRoute', 'differencePerAed',
];
const QUOTATION_COLUMNS = [
  'id', 'createdAt', 'calculationId', 'route', 'profitType', 'profitValue', 'quantity',
  'costPerAed', 'sellingPrice', 'totalPayment', 'grossProfit',
];

function cell(value) {
  if (value === null || value === undefined) return '';
  const text = value instanceof Date ? value.toISOString() : String(value);
  // Neutralise spreadsheet formulas, then quote per RFC 4180.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

function build(columns, rows) {
  const lines = [columns.join(','), ...rows.map((row) => columns.map((c) => cell(row[c])).join(','))];
  return `﻿${lines.join('\r\n')}\r\n`; // BOM so Excel reads UTF-8
}

export const calculationsToCsv = (rows) => build(CALCULATION_COLUMNS, rows);
export const quotationsToCsv = (rows) => build(QUOTATION_COLUMNS, rows);
